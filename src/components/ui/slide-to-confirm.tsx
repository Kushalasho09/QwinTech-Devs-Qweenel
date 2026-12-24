"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlideToConfirmProps {
  label?: string;
  busyLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  /** Icon on the handle */
  icon?: ReactNode;
  tone?: "emerald" | "ink" | "danger" | "calm";
  /** Return a promise to keep the busy state until it settles. A rejection slides the handle back. */
  onConfirm?: () => Promise<unknown> | void;
  /** Go back to the start this many ms after success. Leave empty to stay confirmed. */
  resetAfter?: number;
  disabled?: boolean;
  className?: string;
}

type Phase = "idle" | "busy" | "done" | "error";

const TONES = {
  emerald: {
    track:
      "bg-emerald-500/12 text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-200 border border-[#059669]/20",
    fill: "bg-[var(--fy-600,#059669)]",
    on: "text-white",
    knob: "bg-white text-[#059669] dark:bg-[#0f1712] dark:text-emerald-300",
  },
  ink: {
    track:
      "bg-zinc-200/70 text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300",
    fill: "bg-zinc-900 dark:bg-zinc-100",
    on: "text-white dark:text-zinc-900",
    knob: "bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white",
  },
  danger: {
    track:
      "bg-red-100 text-red-800 dark:bg-red-500/[0.14] dark:text-red-200 border border-red-500/20",
    fill: "bg-red-600",
    on: "text-white",
    knob: "bg-white text-red-600",
  },
  calm: {
    track:
      "bg-sky-100 text-sky-800 dark:bg-sky-400/[0.14] dark:text-sky-200",
    fill: "bg-sky-600",
    on: "text-white",
    knob: "bg-white text-sky-700",
  },
} as const;

const KNOB = 52;
const PAD = 5;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export function SlideToConfirm({
  label = "Slide to confirm",
  busyLabel = "Processing",
  doneLabel = "Done",
  errorLabel = "Didn't go through",
  icon = <ArrowRight className="size-5" strokeWidth={2.4} />,
  tone = "emerald",
  onConfirm,
  resetAfter,
  disabled,
  className,
}: SlideToConfirmProps) {
  const reduce = useReducedMotion();
  const t = TONES[tone];
  const [phase, setPhase] = useState<Phase>("idle");
  const [held, setHeld] = useState(false);
  const [end, setEnd] = useState(280);
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const drag = useRef<{ id: number; grab: number } | null>(null);
  const timer = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const el = track.current;
    if (!el) return;
    const fit = () => setEnd(Math.max(80, el.clientWidth - KNOB - PAD * 2));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      alive.current = false;
      ro.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);

  const fill = useTransform(
    x,
    (v) => `inset(0px ${Math.max(0, end - v)}px 0px 0px round 31px)`
  );
  const lift = useTransform(x, [0, end * 0.55], [1, 0]);
  const dock = useTransform(x, [0, end * 0.35, end], [0.22, 0.75, 1]);
  const dockScale = useTransform(x, [0, end * 0.6, end], [0.86, 0.94, 1]);
  const locked = phase !== "idle" || !!disabled;

  const goBack = (velocity = 0) =>
    reduce
      ? x.set(0)
      : animate(x, 0, {
          type: "spring",
          duration: 0.5,
          bounce: 0.16,
          velocity,
        });

  const confirm = async (velocity = 0) => {
    setPhase("busy");
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.(14);
    }
    if (reduce) x.set(end);
    else animate(x, end, { type: "spring", duration: 0.35, bounce: 0, velocity });
    try {
      await (onConfirm ? onConfirm() : new Promise((r) => setTimeout(r, 900)));
      if (!alive.current) return;
      setPhase("done");
      if (resetAfter !== undefined) {
        timer.current = window.setTimeout(() => {
          if (!alive.current) return;
          setPhase("idle");
          goBack();
        }, resetAfter);
      }
    } catch {
      if (!alive.current) return;
      setPhase("error");
      goBack();
      timer.current = window.setTimeout(() => {
        if (alive.current) setPhase("idle");
      }, 1800);
    }
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (locked || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    x.stop();
    drag.current = { id: e.pointerId, grab: e.clientX - x.get() };
    setHeld(true);
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || locked) return;
    const raw = clamp(e.clientX - d.grab, 0, end);
    x.set(raw);
    if (raw >= end * 0.92) {
      drag.current = null;
      setHeld(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      confirm(x.getVelocity());
    }
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setHeld(false);
    const v = x.getVelocity();
    if (
      x.get() > end * 0.92 ||
      (x.get() > end * 0.5 && x.get() + v * 0.12 > end)
    ) {
      confirm(v);
    } else {
      goBack(v);
    }
  };

  const key = (e: KeyboardEvent) => {
    if (locked) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      const next = clamp(x.get() + end / 10, 0, end);
      x.set(next);
      if (next >= end - 1) confirm();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      x.set(clamp(x.get() - end / 10, 0, end));
    } else if (e.key === "End") {
      confirm();
    } else if (e.key === "Home" || e.key === "Escape") {
      goBack();
    } else {
      return;
    }
    e.preventDefault();
  };

  const text =
    phase === "busy"
      ? busyLabel
      : phase === "done"
        ? doneLabel
        : phase === "error"
          ? errorLabel
          : label;
  const covered = phase === "busy" || phase === "done";

  return (
    <motion.div
      ref={track}
      animate={
        phase === "error" && !reduce ? { x: [0, -7, 6, -4, 2, 0] } : { x: 0 }
      }
      transition={{ duration: 0.38 }}
      className={cn(
        "relative h-[62px] w-full select-none overflow-hidden rounded-full shadow-[inset_0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)]",
        t.track,
        disabled && "opacity-50",
        className
      )}
    >
      <motion.span
        aria-hidden
        style={{ opacity: phase === "error" ? 1 : lift }}
        className="absolute inset-y-0 left-[60px] right-[60px] grid place-items-center whitespace-nowrap text-[14.5px] font-semibold tracking-[-0.015em] max-[419px]:text-[13.5px]"
      >
        <span className="relative truncate max-w-full">
          {phase === "error" ? errorLabel : label}
          {phase === "idle" && !reduce && !held && !disabled && (
            <motion.span
              className="absolute inset-0 text-white/70 dark:text-white [mask-image:linear-gradient(100deg,transparent_38%,#000_50%,transparent_62%)] [mask-size:260%_100%] [-webkit-mask-image:linear-gradient(100deg,transparent_38%,#000_50%,transparent_62%)] [-webkit-mask-size:260%_100%]"
              initial={{ maskPosition: "120% 0" }}
              animate={{ maskPosition: "-20% 0" }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                repeatDelay: 1.6,
                ease: "linear",
              }}
            >
              {label}
            </motion.span>
          )}
        </span>
      </motion.span>

      <motion.span
        aria-hidden
        className="absolute rounded-full border-[1.5px] border-dashed border-current"
        style={{
          opacity: dock,
          scale: dockScale,
          width: KNOB,
          height: KNOB,
          right: PAD,
          top: PAD,
        }}
      />

      <motion.span
        aria-hidden
        style={{ clipPath: fill }}
        className={cn(
          "absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]",
          t.fill,
          t.on
        )}
      >
        <span className="absolute inset-0 grid place-items-center pr-10 text-[14.5px] font-semibold tracking-[-0.01em] text-white">
          {covered ? <span>{text}</span> : null}
        </span>
      </motion.span>

      <motion.div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={covered ? 100 : 0}
        aria-valuetext={
          phase === "idle"
            ? "Hold the right arrow key, or press End, to confirm"
            : text
        }
        aria-disabled={locked}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        style={{ x, width: KNOB, height: KNOB, left: PAD, top: PAD }}
        className={cn(
          "absolute grid touch-none place-items-center rounded-full shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_3px_10px_rgba(0,0,0,0.2)] outline-none focus-visible:ring-[3px] focus-visible:ring-[#059669]",
          t.knob,
          locked ? "cursor-default" : held ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        <motion.span
          className="relative size-6"
          animate={{ scale: held ? 1.12 : 1 }}
          transition={{ type: "spring", duration: 0.25, bounce: 0.2 }}
        >
          <AnimatePresence initial={false}>
            {phase === "busy" ? (
              <motion.svg
                key="busy"
                viewBox="0 0 24 24"
                className="absolute inset-0 size-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, rotate: 360 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 0.15 },
                  rotate: { duration: 0.65, repeat: Infinity, ease: "linear" },
                }}
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeOpacity="0.16"
                />
                <path
                  d="M12 3a9 9 0 0 1 9 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </motion.svg>
            ) : phase === "done" ? (
              <motion.svg
                key="done"
                viewBox="0 0 24 24"
                className="absolute inset-0 size-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
              >
                <motion.path
                  d="m5.5 12.5 4.3 4.3L18.5 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={1}
                  initial={{ strokeDashoffset: reduce ? 0 : 1 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{
                    duration: 0.32,
                    ease: [0.23, 1, 0.32, 1],
                    delay: 0.05,
                  }}
                />
              </motion.svg>
            ) : (
              <motion.span
                key="icon"
                className="absolute inset-0 grid place-items-center"
                initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
                transition={{ duration: 0.14 }}
              >
                {icon}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.span>
      </motion.div>
      <span role="status" className="sr-only">
        {phase === "idle" ? "" : text}
      </span>
    </motion.div>
  );
}

export default SlideToConfirm;

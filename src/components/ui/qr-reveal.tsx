"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

const DEFAULT_CODE = [
  "1111111001001100101111111",
  "1000001000001111101000001",
  "1011101011000011001011101",
  "1011101011010110001011101",
  "1011101011101100101011101",
  "1000001010010111001000001",
  "1111111010101010101111111",
  "0000000011010000000000000",
  "1011111000001101101111100",
  "0011110011010100100100010",
  "0011101110001111001001011",
  "1011100110101000111110001",
  "1110101100011111111010111",
  "1011110001100000100101010",
  "1010101101011011101111011",
  "1001000001010001100110001",
  "1010111001110111111110100",
  "0000000011001001100011000",
  "1111111001000010101010111",
  "1000001011001010100011010",
  "1011101010001111111110111",
  "1011101010000011001011111",
  "1011101011111111100001101",
  "1000001000010000110111001",
  "1111111010111000000111111",
];

const W = 300;
const H = 336;
const SIZE = 240;
const LEFT = (W - SIZE) / 2;
const TOP = 12;
const ORIGIN = { x: W / 2, y: 292 };

const FLY = 0.46;
const JITTER = 0.1;
const SPREAD = 1 - FLY - JITTER;
const GRAINS = 8;
const STRAYS = 420;
const REVEAL = 1.45;
const HIDE = 0.95;

function random(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Field = {
  cell: number;
  squares: { x: number; y: number; at: number }[];
  at: Float32Array;
  bx: Float32Array;
  by: Float32Array;
  tx: Float32Array;
  ty: Float32Array;
  size: Float32Array;
  stray: Uint8Array;
};

function buildQrMatrix(value?: string): string[] {
  if (!value) return DEFAULT_CODE;
  try {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    const rows: string[] = [];
    for (let r = 0; r < n; r++) {
      let row = "";
      for (let c = 0; c < n; c++) {
        row += qr.modules.get(r, c) ? "1" : "0";
      }
      rows.push(row);
    }
    return rows;
  } catch {
    return DEFAULT_CODE;
  }
}

function buildField(matrix: string[]): Field {
  const cell = SIZE / matrix.length;
  const rand = random(7);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const cells: { x: number; y: number; d: number }[] = [];
  matrix.forEach((row, r) =>
    [...row].forEach((bit, c) => {
      if (bit !== "1") return;
      const x = LEFT + c * cell;
      const y = TOP + r * cell;
      cells.push({
        x,
        y,
        d: Math.hypot(x + cell / 2 - ORIGIN.x, y + cell / 2 - ORIGIN.y),
      });
    })
  );
  const near = Math.min(...cells.map((c) => c.d));
  const far = Math.max(...cells.map((c) => c.d));
  const span = Math.max(far - near, 1);
  const squares = cells.map((c) => ({
    x: c.x,
    y: c.y,
    at: ((c.d - near) / span) * SPREAD,
  }));

  const count = squares.length * GRAINS + STRAYS;
  const field: Field = {
    cell,
    squares,
    at: new Float32Array(count),
    bx: new Float32Array(count),
    by: new Float32Array(count),
    tx: new Float32Array(count),
    ty: new Float32Array(count),
    size: new Float32Array(count),
    stray: new Uint8Array(count),
  };
  let i = 0;
  const add = (tx: number, ty: number, at: number, stray: boolean) => {
    field.tx[i] = tx;
    field.ty[i] = ty;
    field.at[i] = Math.max(0, at + (rand() - 0.5) * JITTER);
    field.bx[i] = ORIGIN.x + (tx - ORIGIN.x) * 0.7 + gauss() * 46;
    field.by[i] = ORIGIN.y + (ty - ORIGIN.y) * 0.55 - rand() * 46;
    field.size[i] = stray ? 0.6 + rand() * 0.8 : 0.8 + rand() * 1.1;
    field.stray[i] = stray ? 1 : 0;
    i += 1;
  };
  for (const sq of squares) {
    for (let g = 0; g < GRAINS; g++) {
      add(sq.x + rand() * cell, sq.y + rand() * cell, sq.at, false);
    }
  }
  for (let k = 0; k < STRAYS; k++) {
    const tx = LEFT - 20 + rand() * (SIZE + 40);
    const ty = TOP - 16 + rand() * (SIZE + 24);
    const d = Math.hypot(tx - ORIGIN.x, ty - ORIGIN.y);
    add(tx, ty, ((d - near) / span) * SPREAD, true);
  }
  return field;
}

const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const glide = (t: number) => 1 - (1 - t) ** 2.4;

function draw(canvas: HTMLCanvasElement, f: Field, s: number, plain: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = canvas.width / W;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const ink = getComputedStyle(canvas).color;

  const frame = 0.25 * (1 - smooth(0, 0.35, s));
  if (frame > 0.01) {
    const pad = 6;
    const arm = 24;
    const x0 = LEFT - pad;
    const y0 = TOP - pad;
    const x1 = LEFT + SIZE + pad;
    const y1 = TOP + SIZE + pad;
    ctx.globalAlpha = frame;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0 + arm);
    ctx.arcTo(x0, y0, x0 + arm, y0, 8);
    ctx.lineTo(x0 + arm, y0);
    ctx.moveTo(x1 - arm, y0);
    ctx.arcTo(x1, y0, x1, y0 + arm, 8);
    ctx.lineTo(x1, y0 + arm);
    ctx.moveTo(x1, y1 - arm);
    ctx.arcTo(x1, y1, x1 - arm, y1, 8);
    ctx.lineTo(x1 - arm, y1);
    ctx.moveTo(x0 + arm, y1);
    ctx.arcTo(x0, y1, x0, y1 - arm, 8);
    ctx.lineTo(x0, y1 - arm);
    ctx.stroke();
  }
  if (s <= 0) {
    ctx.globalAlpha = 1;
    return;
  }
  ctx.fillStyle = ink;

  if (!plain) {
    for (let i = 0; i < f.at.length; i++) {
      const local = (s - f.at[i]) / FLY;
      if (local <= 0) continue;
      const stray = f.stray[i] === 1;
      if (local >= 1 && !stray) continue;
      const e = glide(Math.min(1, local));
      const u = 1 - e;
      const x = u * u * ORIGIN.x + 2 * u * e * f.bx[i] + e * e * f.tx[i];
      const y = u * u * ORIGIN.y + 2 * u * e * f.by[i] + e * e * f.ty[i];
      const alpha = stray
        ? Math.min(1, local * 4) * (1 - smooth(0.45, 1, local)) * 0.7
        : Math.min(1, local * 4) * (1 - smooth(0.82, 1, local));
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const r = f.size[i];
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
  }

  for (const sq of f.squares) {
    const local = (s - sq.at) / FLY;
    const alpha = plain
      ? Math.min(1, Math.max(0, local))
      : smooth(0.72, 1.05, local);
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    ctx.fillRect(sq.x, sq.y, f.cell + 0.4, f.cell + 0.4);
  }
  ctx.globalAlpha = 1;
}

export function QrReveal({
  value,
  label = "qweenel.in/onboard",
  className,
}: {
  /** URL or text encoded into the real scannable QR code. */
  value?: string;
  /** Display label shown under the QR once it lands. */
  label?: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeline = useMotionValue(0);
  const [landed, setLanded] = useState(false);

  const field = useMemo(() => buildField(buildQrMatrix(value)), [value]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const paint = () => draw(canvas, field, timeline.get(), reduceMotion);
    paint();
    const stop = timeline.on("change", paint);
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", paint);
    const observer = new MutationObserver(paint);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => {
      stop();
      media.removeEventListener("change", paint);
      observer.disconnect();
    };
  }, [field, timeline, reduceMotion]);

  useEffect(() => {
    const from = timeline.get();
    const to = shown ? 1 : 0;
    if (from === to) return;
    const whole = shown ? REVEAL : HIDE;
    const controls = animate(timeline, to, {
      duration: whole * Math.abs(to - from),
      ease: "linear",
      onComplete: () => setLanded(shown),
    });
    return () => controls.stop();
  }, [shown, timeline]);

  return (
    <div
      className={cn("relative mx-auto max-w-full", className)}
      style={{ width: W, height: H }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`QR code for ${label}`}
        aria-hidden={!shown}
        className="absolute inset-0 size-full text-[#131a15]"
      />
      <AnimatePresence>
        {shown && landed && (
          <motion.p
            className="absolute inset-x-0 mx-auto max-w-[260px] truncate text-center font-mono text-[11.5px] text-[#545d57]"
            style={{ top: TOP + SIZE + 6 }}
            initial={{ opacity: 0, y: -2, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          >
            {label}
          </motion.p>
        )}
      </AnimatePresence>
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => {
          setLanded(false);
          setShown((o) => !o);
        }}
        className="absolute left-1/2 flex h-10 -translate-x-1/2 cursor-pointer touch-manipulation items-center gap-2 rounded-full bg-white pr-4 pl-3 text-[14px] font-semibold text-[#131a15] shadow-[0_0_0_1px_rgba(5,150,105,0.18),0_2px_6px_rgba(19,26,21,0.06),0_10px_22px_-8px_rgba(5,150,105,0.28)] outline-hidden transition-[scale,background-color] duration-150 ease-out hover:bg-[#f0fdf4] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[#059669] active:scale-[0.96]"
        style={{ top: ORIGIN.y - 8 }}
      >
        <svg
          viewBox="0 0 16 16"
          className="size-4 text-[#059669]"
          fill="currentColor"
          aria-hidden
        >
          <path d="M2 2h5v5H2V2Zm1.5 1.5v2h2v-2h-2ZM9 2h5v5H9V2Zm1.5 1.5v2h2v-2h-2ZM2 9h5v5H2V9Zm1.5 1.5v2h2v-2h-2ZM9 9h2v2H9V9Zm3 0h2v2h-2V9Zm-3 3h2v2H9v-2Zm3 0h2v2h-2v-2Z" />
        </svg>
        <span className="grid">
          <span
            className={cn(
              "col-start-1 row-start-1 transition-[opacity] duration-150",
              shown && "opacity-0"
            )}
          >
            Show code
          </span>
          <span
            className={cn(
              "col-start-1 row-start-1 transition-[opacity] duration-150",
              !shown && "opacity-0"
            )}
          >
            Hide code
          </span>
        </span>
      </button>
    </div>
  );
}

export default QrReveal;

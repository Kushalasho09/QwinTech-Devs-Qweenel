"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type WarpItem = {
  src: string;
  alt: string;
  title: string;
  /** A short line under the title: what the work was. */
  meta?: string;
  href?: string;
  /** Optional video URL when used for video showcase cards. */
  videoSrc?: string;
  /** Optional step badge text. */
  badge?: string;
};

type Props = {
  items: WarpItem[];
  /** How far the grid bends when the page moves fast, 0 (flat) to 1.5. */
  warp?: number;
  /** Each card's shape, width over height. */
  aspect?: number;
  className?: string;
  /** Optional click handler when a card is clicked. */
  onItemClick?: (item: WarpItem, index: number) => void;
  /** Optional inline overlay rendered inside [data-picture] (e.g. inline video player). */
  renderPictureOverlay?: (item: WarpItem, index: number) => ReactNode;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const EASE = "cubic-bezier(0.19, 1, 0.22, 1)";

const VERTEX = `#version 300 es
in vec2 a_uv;
uniform vec4 u_rect;
uniform vec2 u_view;
uniform float u_bend;
uniform float u_grow;
out vec2 v_uv;

void main() {
  vec2 size = u_rect.zw;
  vec2 mid = u_rect.xy + size * 0.5;
  float cx = u_view.x * 0.5;
  float g = u_grow * u_grow * (3.0 - 2.0 * u_grow);
  float solo = step(u_view.x * 0.7, size.x);
  float scale = mix(mix(0.71, 0.82, solo), 1.0, g);
  float side = mid.x < cx ? -1.0 : 1.0;
  float a = (1.0 - g) * 0.055 * side * (1.0 - solo);
  vec2 pivot = vec2(-side * 0.5 * (1.0 - solo), 0.5) * size;
  vec2 local = ((a_uv - 0.5) * size - pivot) * scale;
  local = pivot + vec2(local.x * cos(a) - local.y * sin(a), local.x * sin(a) + local.y * cos(a));
  vec2 p = mid + local;
  float yc = clamp((p.y - u_view.y * 0.5) / (u_view.y * 0.5), -1.4, 1.4);
  p.x = cx + (p.x - cx) * (1.0 + u_bend * 0.05 * yc * yc);
  vec2 clip = p / u_view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = a_uv;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
uniform vec2 u_image_size;
uniform vec4 u_rect;
uniform float u_radius;
uniform float u_hover;
uniform float u_grow;
uniform vec2 u_view;
out vec4 color;

void main() {
  float g = u_grow * u_grow * (3.0 - 2.0 * u_grow);
  float solo = step(u_view.x * 0.7, u_rect.z);
  float scale = mix(mix(0.71, 0.82, solo), 1.0, g);
  vec2 size = u_rect.zw * scale;
  vec2 q = abs(v_uv - 0.5) * size - (size * 0.5 - u_radius);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - u_radius;
  float alpha = 1.0 - smoothstep(-0.75, 0.75, dist);
  if (alpha <= 0.0) discard;
  float box = u_rect.z / u_rect.w;
  float pic = u_image_size.x / u_image_size.y;
  vec2 cover = pic > box ? vec2(box / pic, 1.0) : vec2(1.0, pic / box);
  vec2 uv = (v_uv - 0.5) * cover * scale * scale * (1.0 - 0.05 * u_hover) + 0.5;
  color = vec4(texture(u_image, uv).rgb * alpha, alpha);
}`;

type Card = {
  tex: WebGLTexture;
  w: number;
  h: number;
  ready: boolean;
  img: HTMLImageElement | null;
  hover: number;
  target: number;
  grow: number;
  goal: number;
};

const reducedMotion = () =>
  typeof window !== "undefined" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

function Roll({ text, shown }: { text: string; shown: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = [...el.children] as HTMLSpanElement[];
    if (first.current || reducedMotion()) {
      first.current = false;
      spans.forEach((s) =>
        Object.assign(s.style, {
          transition: "none",
          transform: shown || reducedMotion() ? "none" : "translateY(-110%)",
        })
      );
      return;
    }
    if (!shown) {
      spans.forEach((s, i) =>
        Object.assign(s.style, {
          transition: `transform 420ms cubic-bezier(0.55, 0, 0.75, 0) ${i * 10}ms`,
          transform: "translateY(-110%)",
        })
      );
      return;
    }
    spans.forEach((s) =>
      Object.assign(s.style, { transition: "none", transform: "translateY(110%)" })
    );
    void el.offsetWidth;
    const raf = requestAnimationFrame(() =>
      spans.forEach((s, i) =>
        Object.assign(s.style, {
          transition: `transform 900ms ${EASE} ${i * 24}ms`,
          transform: "none",
        })
      )
    );
    return () => cancelAnimationFrame(raf);
  }, [shown, text]);

  return (
    <span
      className="relative inline-block overflow-hidden pb-[0.14em] align-top"
      style={{ marginBottom: "-0.14em" }}
    >
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {[...text].map((ch, i) => (
          <span
            key={i}
            className="inline-block whitespace-pre will-change-transform"
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}

function Scramble({ text, shown }: { text: string; shown: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (first.current || reducedMotion()) {
      first.current = false;
      el.textContent = text;
      return;
    }
    const glyphs = "ABCDEFGHJKLMNOPRSTUVWXYZ0123456789+*#&/()";
    const noise = (n: number) =>
      Array.from(
        { length: n },
        () => glyphs[Math.floor(Math.random() * glyphs.length)]
      ).join("");
    const start = performance.now();
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 50) {
        last = now;
        if (!shown) {
          el.textContent =
            text.slice(0, 2) +
            noise(
              Math.min(text.length - 2, 3 + Math.floor(Math.random() * 4))
            );
        } else {
          const done = clamp(Math.floor((now - start - 60) / 16), 0, text.length);
          el.textContent =
            text.slice(0, done) + noise(Math.min(4, text.length - done));
          if (done === text.length) return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shown, text]);

  return (
    <span aria-label={text}>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}

export function WarpGrid({
  items,
  warp = 1,
  aspect = 16 / 9,
  className = "",
  onItemClick,
  renderPictureOverlay,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [gl, setGl] = useState(true);
  const [settled, setSettled] = useState(true);
  const settings = useRef({ warp });
  useEffect(() => {
    settings.current = { warp };
  });

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("webgl2", {
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
    });
    if (!ctx) {
      setGl(false);
      return;
    }
    const g = ctx;
    const shaders: WebGLShader[] = [];
    const shader = (type: number, src: string) => {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS))
        console.warn("WarpGrid shader:", g.getShaderInfoLog(s));
      shaders.push(s);
      return s;
    };
    const program = g.createProgram()!;
    g.attachShader(program, shader(g.VERTEX_SHADER, VERTEX));
    g.attachShader(program, shader(g.FRAGMENT_SHADER, FRAGMENT));
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) {
      setGl(false);
      return;
    }
    g.useProgram(program);
    const COLS = 24;
    const ROWS = 18;
    const pts: number[] = [];
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++) {
        const [x0, x1, y0, y1] = [
          i / COLS,
          (i + 1) / COLS,
          j / ROWS,
          (j + 1) / ROWS,
        ];
        pts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    const buffer = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(pts), g.STATIC_DRAW);
    const at = g.getAttribLocation(program, "a_uv");
    g.enableVertexAttribArray(at);
    g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const count = pts.length / 2;
    const u = Object.fromEntries(
      [
        "u_rect",
        "u_view",
        "u_bend",
        "u_image_size",
        "u_radius",
        "u_hover",
        "u_grow",
      ].map((n) => [n, g.getUniformLocation(program, n)])
    );
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

    const slots = [
      ...list.current!.querySelectorAll<HTMLElement>("[data-picture]"),
    ];
    const links = [
      ...list.current!.querySelectorAll<HTMLElement>("[data-card]"),
    ];
    let live = true;
    const loading: HTMLImageElement[] = [];
    const cards: Card[] = items.map((it) => {
      const tex = g.createTexture()!;
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(
        g.TEXTURE_2D,
        0,
        g.RGBA,
        1,
        1,
        0,
        g.RGBA,
        g.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 0])
      );
      const card: Card = {
        tex,
        w: 1,
        h: 1,
        ready: false,
        img: null,
        hover: 0,
        target: 0,
        grow: -1,
        goal: 0,
      };
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = async () => {
        await img.decode().catch(() => {});
        if (!live || g.isContextLost()) return;
        card.img = img;
        wake();
      };
      img.src = it.src;
      loading.push(img);
      return card;
    });

    const offs = links.map((el, i) => {
      const enter = () => {
        cards[i].target = 1;
        wake();
      };
      const leave = () => {
        cards[i].target = 0;
        wake();
      };
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("focusin", enter);
      el.addEventListener("focusout", leave);
      return () => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("focusin", enter);
        el.removeEventListener("focusout", leave);
      };
    });

    const upload = (y: number) => {
      let pick = -1;
      let best = Infinity;
      cards.forEach((c, i) => {
        if (c.ready || !c.img || !boxes[i]) return;
        const top = boxes[i].y - y;
        const d =
          top + boxes[i].h < 0
            ? -(top + boxes[i].h)
            : Math.max(0, top - vh);
        if (d < vh && d < best) {
          best = d;
          pick = i;
        }
      });
      if (pick < 0) return false;
      const c = cards[pick];
      const img = c.img!;
      g.bindTexture(g.TEXTURE_2D, c.tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(
        g.TEXTURE_2D,
        g.TEXTURE_MIN_FILTER,
        g.LINEAR_MIPMAP_LINEAR
      );
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      Object.assign(c, {
        w: img.naturalWidth,
        h: img.naturalHeight,
        ready: true,
        img: null,
      });
      slots[pick]?.querySelector("img")?.style.setProperty("opacity", "0");
      redraw = true;
      return true;
    };

    let boxes: { x: number; y: number; w: number; h: number }[] = [];
    let vw = 0;
    let vh = 0;
    let redraw = true;
    const measure = () => {
      const sy = window.scrollY;
      boxes = slots.map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left, y: b.top + sy, w: b.width, h: b.height };
      });
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      g.viewport(0, 0, cv.width, cv.height);
      redraw = true;
    };
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    ro.observe(list.current!);
    addEventListener("resize", measure);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastY = window.scrollY;
    let drawnY = NaN;
    let speed = 0;
    let frame = 0;
    let calm = true;
    let calmSince = 0;
    let lastT = performance.now();
    const watched = list.current!;
    let running = false;
    let onScreen = true;
    const wake = () => {
      if (running || !onScreen) return;
      running = true;
      lastY = window.scrollY;
      lastT = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const watch = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        if (!onScreen) {
          g.clearColor(0, 0, 0, 0);
          g.clear(g.COLOR_BUFFER_BIT);
        }
        wake();
      },
      { rootMargin: "100px" }
    );
    watch.observe(watched);
    addEventListener("scroll", wake, { passive: true });

    const tick = () => {
      if (!onScreen) {
        running = false;
        return;
      }
      const y = window.scrollY;
      const raw = reduced ? 0 : clamp(Math.abs(y - lastY) / 34, 0, 1.2);
      lastY = y;
      speed += (raw - speed) * 0.12;
      let moving = speed > 0.001;
      if (upload(y)) moving = true;
      const dtr = Math.min(0.05, (performance.now() - lastT) / 1000);
      lastT = performance.now();
      const ease = 1 - Math.exp(-dtr * 5);
      for (const c of cards) {
        c.hover += (c.target - c.hover) * ease;
        if (Math.abs(c.target - c.hover) > 0.002) moving = true;
      }
      const follow = 1 - Math.exp(-dtr * 4.5);
      boxes.forEach((b, i) => {
        const c = cards[i];
        const top = b.y - y;
        const seen = top < vh && top + b.h > 0;
        const reach = reduced
          ? 1
          : clamp(Math.min(vh - top, top + b.h) / (vh * 0.55), 0, 1);
        if (!seen) {
          c.goal = 0;
          c.grow = reduced ? 1 : 0;
          return;
        }
        if (c.grow < 0) c.goal = c.grow = 1;
        c.goal = Math.max(c.goal, calm ? 1 : reach);
        c.grow += (c.goal - c.grow) * follow;
        if (Math.abs(c.goal - c.grow) > 0.002) moving = true;
      });
      if (!reduced) {
        if (speed > 0.12) {
          calmSince = 0;
          if (calm) setSettled((calm = false));
        } else if (!calm && speed < 0.04) {
          calmSince ||= performance.now();
          if (performance.now() - calmSince > 140 || !moving)
            setSettled((calm = true));
          else moving = true;
        }
      }
      if (moving || redraw || y !== drawnY) {
        redraw = false;
        drawnY = y;
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.uniform2f(u.u_view, vw, vh);
        g.uniform1f(u.u_bend, speed * settings.current.warp);
        boxes.forEach((b, i) => {
          const top = b.y - y;
          if (top + b.h < -200 || top > vh + 200 || !cards[i].ready) return;
          const c = cards[i];
          g.bindTexture(g.TEXTURE_2D, c.tex);
          g.uniform4f(u.u_rect, b.x, top, b.w, b.h);
          g.uniform2f(u.u_image_size, c.w, c.h);
          g.uniform1f(u.u_hover, reduced ? 0 : c.hover);
          g.uniform1f(u.u_grow, Math.max(0, c.grow));
          g.uniform1f(u.u_radius, Math.min(16, b.w * 0.03));
          g.drawArrays(g.TRIANGLES, 0, count);
        });
      }
      if (moving) frame = requestAnimationFrame(tick);
      else running = false;
    };
    wake();
    return () => {
      live = false;
      loading.forEach((img) => (img.onload = null));
      cancelAnimationFrame(frame);
      watch.disconnect();
      ro.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("resize", measure);
      offs.forEach((off) => off());
      cards.forEach((c) => g.deleteTexture(c.tex));
      g.deleteBuffer(buffer);
      g.deleteProgram(program);
      shaders.forEach((s) => g.deleteShader(s));
      slots.forEach((el) =>
        el.querySelector("img")?.style.removeProperty("opacity")
      );
    };
  }, [items]);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 size-full ${
          gl ? "" : "hidden"
        }`}
      />
      <ul
        ref={list}
        className="relative z-10 grid grid-cols-1 gap-x-[clamp(0.75rem,1.6vw,1.5rem)] gap-y-[clamp(2.5rem,6vw,4.5rem)] sm:grid-cols-2"
      >
        {items.map((it, i) => {
          const overlay = renderPictureOverlay?.(it, i);
          const body = (
            <>
              <div
                data-picture
                className="relative w-full"
                style={{ aspectRatio: aspect }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.src}
                  alt={it.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full rounded-[16px] object-cover transition-opacity duration-300"
                />
                {it.videoSrc && !overlay && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                  >
                    <span className="grid size-13 place-items-center rounded-full bg-[linear-gradient(110deg,#10b981,#059669_52%,#047857)] text-white shadow-[0_14px_28px_-8px_rgba(5,150,105,0.85)] ring-4 ring-white/55 transition-transform duration-300 group-hover:scale-110">
                      <svg viewBox="0 0 24 24" className="ml-0.5 size-5 fill-current">
                        <polygon points="6,4 20,12 6,20" />
                      </svg>
                    </span>
                  </span>
                )}
                {overlay}
              </div>
              <p className="relative mt-4 text-[clamp(1.2rem,2vw,1.65rem)] leading-tight font-semibold tracking-[-0.02em] text-[#131a15]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="absolute top-1/2 left-0 h-[0.8em] w-[0.8em] -translate-x-2 -translate-y-1/2 text-[#059669] opacity-0 transition-[opacity,translate] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                >
                  <path
                    d="M2 10h15M11 4l6 6-6 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="inline-block transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[1.15em] group-focus-visible:translate-x-[1.15em]">
                  <Roll text={it.title} shown={settled} />
                </span>
              </p>
              {it.meta && (
                <p className="mt-1.5 text-[14px] leading-5 text-[#545d57]">
                  <Scramble text={it.meta} shown={settled} />
                </p>
              )}
            </>
          );
          return (
            <li key={it.title + i}>
              {overlay ? (
                <div data-card className="group block w-full rounded-[16px]">
                  {body}
                </div>
              ) : onItemClick ? (
                <button
                  type="button"
                  data-card
                  onClick={() => onItemClick(it, i)}
                  className="group block w-full cursor-pointer rounded-[16px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#059669]"
                >
                  {body}
                </button>
              ) : it.href ? (
                <a
                  data-card
                  href={it.href}
                  className="group block rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#059669]"
                >
                  {body}
                </a>
              ) : (
                <div data-card className="group">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default WarpGrid;

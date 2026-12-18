import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Image as Picture,
  Sparkles,
} from "lucide-react";
import { Landscape } from "./Landscape";
import artwork from "./art/Warfarin-Landscape-SR.webp";

const slides = [
  [
    "home",
    "Fallight",
    "你好，我是坠光",
    "在这里，记录学习的足迹，分享自己做的小工具。",
  ],
  ["film", "Fallight · 余晖", "网站宣传短片", "走进 Fallight 的光影与交互动效。"],
  [
    "tools",
    "工具箱",
    "实用工具与效率插件",
    "收藏对话中的灵感，为回答添上配图。",
  ],
  ["notes", "创作空间", "知识笔记与创意作品", "翻阅学习笔记，收藏喜欢的壁纸。"],
  [
    "lab",
    "实验室",
    "交互模拟与技术探索",
    "动手调节电路参数，看看波形如何变化。",
  ],
  [
    "releases",
    "软件发布中心",
    "应用发布与版本更新",
    "在线体验「吃了吗」，或下载安卓应用。",
  ],
] as const;
const count = slides.length;
function Graphic({ id, dark }: { id: string; dark: boolean }) {
  if (id === "home") return <Landscape dark={dark} />;
  if (id === "film") return <img className="hero-art" src="/films/afterlight-cover.jpg" alt="" />;
  if (id === "notes") return <img className="hero-art" src={artwork} alt="" />;
  if (id === "releases")
    return (
      <div className="hero-art dish">
        <img src="/downloads/chilema.png" alt="" />
      </div>
    );
  if (id === "tools")
    return (
      <div className="hero-art desk">
        <div className="browser-art">
          <div>● ● ●</div>
          <Picture />
          <Bookmark fill="currentColor" />
          <Sparkles />
        </div>
      </div>
    );
  return (
    <div className="hero-art scope">
      <svg viewBox="0 0 500 300" fill="none" aria-hidden="true">
        <defs>
          <pattern
            id="grid"
            width="25"
            height="25"
            patternUnits="userSpaceOnUse"
          >
            <path d="M0 25V0H25" stroke="#b8b4fc" opacity=".36" />
          </pattern>
        </defs>
        <rect width="500" height="300" rx="24" fill="#252445" />
        <rect width="500" height="300" rx="24" fill="url(#grid)" />
        <path d="M20 145H480" stroke="#aba4ff" strokeDasharray="6 6" />
        {[0.008, 0.018].map((k, i) => (
          <polyline
            key={k}
            stroke={i ? "#ffb563" : "#67e2da"}
            strokeWidth="4"
            points={Array.from({ length: 451 }, (_, x) =>
              [
                x + 25,
                145 +
                  120 *
                    Math.exp(-k * x) *
                    (Math.cos(x * 0.052) + (k / 0.052) * Math.sin(x * 0.052)),
              ].join(","),
            ).join(" ")}
          />
        ))}
        <circle cx="28" cy="24" r="5" fill="#67e2da" />
        <text x="43" y="29" fill="#eeeaff" fontFamily="monospace">
          RLC
        </text>
      </svg>
    </div>
  );
}

export function Carousel({ dark }: { dark: boolean }) {
  const [index, setIndex] = useState(0);
  const [motion, setMotion] = useState<"auto" | "button" | "swipe">("auto");
  const [focused, setFocused] = useState(false);
  const [dragging, drag] = useState(false);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const root = useRef<HTMLElement>(null);
  function shift(n: number, source: typeof motion = "button") {
    setMotion(source);
    setIndex((i) => (i + n + count) % count);
  }
  useEffect(() => {
    const hero = root.current!;
    let accumulated = 0;
    let lastEvent = -Infinity;
    let lastShift = -Infinity;
    function wheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        start.current !== null ||
        !matchMedia("(min-width: 651px) and (any-pointer: fine)").matches
      )
        return;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      const now = performance.now();
      const gap = now - lastEvent;
      lastEvent = now;
      // Ignore the rest of an inertial gesture after switching slides.
      if (now - lastShift < 500 || (accumulated === 0 && gap < 120)) return;
      if (gap > 160 || accumulated * delta < 0) accumulated = 0;
      accumulated += delta * (event.deltaMode === 0 ? 1 : 40);
      if (Math.abs(accumulated) < 35) return;
      shift(Math.sign(accumulated));
      accumulated = 0;
      lastShift = now;
    }
    hero.addEventListener("wheel", wheel, { passive: false });
    return () => hero.removeEventListener("wheel", wheel);
  }, []);
  useEffect(() => {
    if (
      focused ||
      dragging ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let timer: number | undefined;
    const visible = () => {
      clearTimeout(timer);
      if (!document.hidden)
        timer = window.setTimeout(() => shift(1, "auto"), 5000);
    };
    visible();
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [index, focused, dragging]);
  function end() {
    start.current = null;
    drag(false);
    root.current?.style.removeProperty("--drag");
  }
  return (
    <section
      className="carousel"
      ref={root}
      aria-label="首页轮播"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          shift(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div
        className="slides"
        data-motion={motion}
        data-dragging={dragging}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          start.current = e.clientX;
          setMotion("swipe");
          moved.current = false;
          drag(true);
          (e.target as HTMLElement)
            .closest<HTMLElement>(".slide")
            ?.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (start.current === null || !e.isPrimary) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 8) moved.current = true;
          root.current?.style.setProperty("--drag", dx + "px");
        }}
        onPointerUp={(e) => {
          if (start.current === null || !e.isPrimary) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 38) {
            moved.current = true;
            shift(dx < 0 ? 1 : -1, "swipe");
          }
          end();
        }}
        onPointerCancel={end}
        onClickCapture={(e) => {
          if (moved.current && e.detail) e.preventDefault();
        }}
      >
        {slides.map(([id, title, label, description], i) => {
          const half = Math.floor(count / 2);
          const offset = ((i - index + count + half) % count) - half;
          const Tag = i === 0 ? "div" : "a";
          return (
            <Tag
              key={id}
              href={i ? "#" + (id === "film" ? "notes" : id) : undefined}
              className={"slide " + id + "-slide"}
              inert={i !== index}
              style={{
                transform:
                  "translateX(calc(" + offset * 100 + "% + var(--drag, 0px)))",
                visibility: Math.abs(offset) > 1 ? "hidden" : "visible",
              }}
              onBlur={() => setFocused(false)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) setFocused(true);
              }}
            >
              <Graphic id={id} dark={dark} />
              <div className="intro">
                <strong>{label}</strong>
                {i === 0 ? (
                  <h1>
                    Fallight<span>.</span>
                  </h1>
                ) : (
                  <div className="slide-title">
                    {title}
                    <ArrowUpRight />
                  </div>
                )}
                <p>{description}</p>
              </div>
            </Tag>
          );
        })}
      </div>
      <button
        className="slide-arrow previous"
        aria-label="上一张"
        onClick={() => shift(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="slide-arrow next"
        aria-label="下一张"
        onClick={() => shift(1)}
      >
        <ChevronRight />
      </button>
      <div className="pager">
        {slides.map(([id, title], i) => (
          <button
            key={id}
            aria-label={"显示" + title}
            aria-pressed={index === i}
            onClick={() => {
              setMotion("button");
              setIndex(i);
            }}
          />
        ))}
      </div>
    </section>
  );
}

import { useState, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import {
  Sun,
  Moon,
  ArrowUpRight,
  MessagesSquare,
} from "lucide-react";
import { Carousel } from "./Carousel";
import { Catalog, projects } from "./Catalog";

import { Tools } from "./Tools";
import { Studio } from "./Studio";
import { Contact } from "./Contact";
import { Guestbook } from "./Guestbook";

import { usePageTransition } from "./usePageTransition";
import "./style.css";
function NoodleIcon() {
  return <img width="46" height="46" src="/downloads/chilema.png" alt="" />;
}
function SectionIcon({ src }: { src: string }) {
  return <img width="46" height="46" src={src} alt="" />;
}
const sections = [
  ["tools", "工具箱", "实用工具与效率插件", () => <SectionIcon src="/icons/toolbox.svg" />, "#d97732"],
  ["notes", "创作空间", "知识笔记与创意作品", () => <SectionIcon src="/icons/pencil.svg" />, "#498a76"],
  ["lab", "实验室", "交互模拟与技术探索", () => <SectionIcon src="/icons/rlc-vt.svg" />, "#8766bc"],
  ["releases", "软件发布中心", "应用发布与版本更新", NoodleIcon, "#ffad59"],
] as const;
const media = matchMedia("(prefers-color-scheme: dark)");
function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [system, setSystem] = useState(media.matches);
  const { hash, pageRef } = usePageTransition();
  const dark = theme ? theme === "dark" : system;
  const detail = projects.find((item) => hash === item.href);
  const current = sections.find(([id]) =>
    detail ? detail.group === id : hash === "#" + id,
  );
  const route = current?.[0];
  const guestbook = hash === "#guestbook";
  useEffect(() => {
    const titles = {
      tools: "工具箱 · Fallight",
      lab: "实验室 · Fallight",
      notes: "创作空间 · Fallight",
      releases: "软件发布中心 · Fallight",
    };
    document.title = guestbook ? "留言板 · Fallight" : detail
      ? detail.title + " · " + titles[detail.group]
      : route
        ? titles[route]
        : "Fallight · 坠光的个人主页";
  }, [route, detail, guestbook]);
  useEffect(() => {
    function change() {
      setSystem(media.matches);
    }
    media.addEventListener("change", change);
    return () => {
      media.removeEventListener("change", change);
    };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  function toggle() {
    const next = dark ? "light" : "dark";
    const apply = () => {
      flushSync(() => setTheme(next));
      document.documentElement.dataset.theme = next;
    };
    const doc = document as Document & {
      startViewTransition?: (update: () => void) => { finished: Promise<void> };
    };
    if (
      doc.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.documentElement.dataset.wipe = next;
      const transition = doc.startViewTransition(apply);
      void transition.finished.finally(() => {
        if (document.documentElement.dataset.wipe === next)
          delete document.documentElement.dataset.wipe;
      });
    } else apply();
    try {
      localStorage.theme = next;
    } catch {}
  }
  return (
    <>
      <header>
        <a href="#" className="brand">
          <img width="34" alt="" src="/mark.svg" />
          Fallight
        </a>
        <Contact />
        <a href="https://github.com/Zhuiguang67">
          GitHub <ArrowUpRight size={16} />
        </a>
        <button
          aria-label={dark ? "切换浅色模式" : "切换深色模式"}
          onClick={toggle}
          onPointerDown={(event) => {
            if (event.pointerType === "touch")
              event.currentTarget.dataset.pressed = "true";
          }}
          onPointerUp={(event) => delete event.currentTarget.dataset.pressed}
          onPointerCancel={(event) => delete event.currentTarget.dataset.pressed}
          onPointerLeave={(event) => delete event.currentTarget.dataset.pressed}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <div ref={pageRef} className="page">
        <main className={!route && !detail && !guestbook ? "home-sequence" : undefined}>
          {guestbook ? <Guestbook /> : detail ? (
            <detail.Page dark={dark} />
          ) : (
            <>
              {route === "tools" ? (
                <Tools />
              ) : route === "notes" ? (
                <Studio />
              ) : route ? (
                <Catalog group={route} />
              ) : (
                <Carousel dark={dark} />
              )}
              <h2>探索空间</h2>
              <nav>
                {sections.map(([id, title, description, Icon, color]) => (
                  <a
                    key={id}
                    href={"#" + id}
                    onPointerDown={(event) => {
                      if (event.pointerType === "touch")
                        event.currentTarget.dataset.pressed = "true";
                    }}
                    onPointerUp={(event) =>
                      delete event.currentTarget.dataset.pressed
                    }
                    onPointerCancel={(event) =>
                      delete event.currentTarget.dataset.pressed
                    }
                    onPointerLeave={(event) =>
                      delete event.currentTarget.dataset.pressed
                    }
                    aria-current={current?.[0] === id ? "page" : undefined}
                  >
                    <i style={{ color }}>
                      <Icon />
                    </i>
                    <ArrowUpRight className="arrow" size={19} />
                    <b>{title}</b>
                    <small>{description}</small>
                  </a>
                ))}
              </nav>
              <a className="guestbook-entry" href="#guestbook">
                <span className="guestbook-entry-icon"><MessagesSquare size={19} /></span>
                访客留言板 <ArrowUpRight size={18} />
              </a>
            </>
          )}
        </main>
        <footer>
          © {new Date().getFullYear()} Fallight <span>fallight.top</span>
        </footer>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

import { useState, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  ArrowUpRight,
  ArrowLeft,
  BookOpen,
  FlaskConical,
  Toolbox,
} from "lucide-react";
import { Landscape } from "./Landscape";
import { Releases } from "./Releases";
import { Tools } from "./Tools";
import { Lab } from "./Lab";
import { usePageTransition } from "./usePageTransition";
import "./style.css";
function NoodleIcon() {
  return <img width="46" height="46" src="/downloads/chilema.png" alt="" />;
}
const sections = [
  ["tools", "工具箱", "ChatMarks · DSH 配图", Toolbox, "#d97732"],
  ["notes", "知识库", "学习笔记与技术经验", BookOpen, "#498a76"],
  ["lab", "实验室", "串联 RLC 电路模拟器", FlaskConical, "#8766bc"],
  [
    "releases",
    "软件发布中心",
    "吃了吗 · v5.0 安卓与网页",
    NoodleIcon,
    "#ffad59",
  ],
] as const;
const media = matchMedia("(prefers-color-scheme: dark)");
function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [system, setSystem] = useState(media.matches);
  const { hash, pageRef } = usePageTransition();
  const dark = theme ? theme === "dark" : system;
  const current = sections.find(([id]) => hash === "#" + id);
  const releases = current?.[0] === "releases";
  const tools = current?.[0] === "tools";
  const lab = current?.[0] === "lab";
  useEffect(() => {
    document.title = releases
      ? "吃了吗 · 软件发布中心 | Fallight"
      : tools
        ? "工具箱 · Fallight"
        : lab
          ? "RLC 模拟器 · 实验室 | Fallight"
          : "Fallight · 坠光的个人主页";
  }, [releases, tools, lab]);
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
    setTheme(next);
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
        <a href="https://github.com/Zhuiguang67">
          GitHub <ArrowUpRight size={16} />
        </a>
        <button
          aria-label={dark ? "切换浅色模式" : "切换深色模式"}
          onClick={toggle}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <div ref={pageRef} className="page">
        <main>
          {releases ? (
            <Releases />
          ) : (
            <>
              {tools ? (
                <Tools />
              ) : lab ? (
                <Lab dark={dark} />
              ) : (
                <section>
                  <Landscape dark={dark} />
                  <div className="intro">
                    {current ? (
                      <>
                        <a href="#">
                          <ArrowLeft size={18} />
                          返回首页
                        </a>
                        <h1 className="small">{current[1]}</h1>
                        <p>{current[2]} · 正在筹备中</p>
                      </>
                    ) : (
                      <>
                        <strong>你好，我是坠光</strong>
                        <h1>
                          Fallight<span>.</span>
                        </h1>
                        <p>在这里，记录学习的足迹，分享自己做的小工具。</p>
                      </>
                    )}
                  </div>
                </section>
              )}
              <h2>探索空间</h2>
              <nav>
                {sections.map(([id, title, description, Icon, color]) => (
                  <a
                    key={id}
                    href={"#" + id}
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

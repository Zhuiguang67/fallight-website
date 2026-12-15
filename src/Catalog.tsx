import { Activity, ArrowLeft, ChevronRight } from "lucide-react";

import { Lab } from "./Lab";
import { Releases } from "./Releases";
import { touchFeedback } from "./touchFeedback";
export const projects = [
  {
    group: "lab",
    Page: Lab,
    icon: (
      <i>
        <Activity size={30} />
      </i>
    ),
    href: "#lab/rlc",
    title: "串联 RLC 模拟器",
    description: "调节电阻、电感和电容，观察三种阻尼下的电压、极点和储能。",
  },
  {
    group: "releases",
    Page: Releases,
    icon: <img src="/downloads/chilema.png" alt="" />,
    href: "#releases/chilema",
    title: "吃了吗",
    version: "v5.0",
    description: "AI 饮食助手，支持拍照识别与饮食问答。提供安卓版和网页版。",
  },
] as const;

export function Catalog({ group }: { group: "lab" | "releases" }) {
  return (
    <div className="tools catalog">
      <a href="#" className="back">
        <ArrowLeft size={17} />
        返回首页
      </a>
      <h1>{group === "lab" ? "实验室" : "软件发布中心"}</h1>
      {projects
        .filter((p) => p.group === group)
        .map((project) => (
          <a key={project.href} href={project.href} className="project-row" {...touchFeedback}>
            {project.icon}
            <div>
              <h2>
                {project.title}
                {"version" in project && <small>{project.version}</small>}
              </h2>
              <p>{project.description}</p>
            </div>
            <ChevronRight />
          </a>
        ))}
    </div>
  );
}

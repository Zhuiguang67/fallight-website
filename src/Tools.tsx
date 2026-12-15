import { ArrowLeft, ChevronDown, Download, ImagePlus, MessagesSquare } from "lucide-react";
import { useEffect, useRef } from "react";

const plugins = [
  {
    id: "chatmarks",
    name: "ChatMarks",
    platform: "Codex 桌面端 · Windows",
    icon: MessagesSquare,
    description:
      "给 Chat 和 Work 的会话标题加上不同图标，一眼分清聊天和工作。也可单独启用本机 Codex 任务标记。",
    steps: [
      "准备好 Node.js 24 和 PowerShell。解压后，用 Codex 打开包含 START.txt 的 ChatMarks 文件夹。",
      "按 START.txt 里的第一步运行自测和预览，确认范围后再启用。自动检查会消耗 Codex 用量。",
      "启用后会修改真实会话标题。请保留本地备份，不要分享使用过的目录。恢复步骤见 SETUP.md。",
    ],
  },
  {
    id: "illustrate-answer",
    name: "DSH 回答配图",
    platform: "DeepSeek Harness · Skill",
    icon: ImagePlus,
    description:
      "让 DSH 在讲解时引用参考图片、绘制曲线，或生成能拖动滑块的交互图表。无需安装文生图模型。",
    steps: [
      "解压后把 illustrate-answer 文件夹放进 DSH 的 skills 目录。Windows 默认位置为 %USERPROFILE%\\.dsh\\skills。",
      "重新打开 DSH，新建会话，试试「用 illustrate-answer 画出正弦曲线，让我调节频率」。",
      "脚本需要 Node.js，绘图需要 Python 和 matplotlib。检索参考图时，搜索词会发送到 Wikimedia Commons。",
    ],
  },
];

function Instructions({ steps }: { steps: string[] }) {
  const details = useRef<HTMLDetailsElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const expanded = useRef(false);

  useEffect(() => () => animation.current?.cancel(), []);

  function toggle() {
    const panel = details.current!;
    const body = content.current!;
    const opening = !expanded.current;
    expanded.current = opening;
    const height = panel.open ? body.getBoundingClientRect().height : 0;
    const opacity = panel.open ? getComputedStyle(body).opacity : "0";
    animation.current?.cancel();
    animation.current = null;

    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !body.animate) {
      panel.open = opening;
      return;
    }
    panel.open = true;
    const next = body.animate(
      [
        { height: height + "px", opacity },
        { height: (opening ? body.scrollHeight : 0) + "px", opacity: opening ? 1 : 0 },
      ],
      { duration: 220, easing: "ease-out", fill: "both" },
    );
    animation.current = next;
    next.onfinish = () => {
      if (animation.current !== next) return;
      panel.open = opening;
      animation.current = null;
      next.cancel();
    };
  }

  return (
    <details ref={details}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          toggle();
        }}
      >
        使用说明 <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div ref={content} className="instructions-content">
        <div>
          <ol>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
    </details>
  );
}

export function Tools() {
  return (
    <div className="tools">
      <a href="#" className="back">
        <ArrowLeft size={17} />
        返回首页
      </a>
      <h1>工具箱</h1>
      <div className="plugins">
        {plugins.map(
          ({ id, name, platform, icon: Icon, description, steps }) => (
            <article key={id} className={id}>
              <div className="plugin-title">
                <i>
                  <Icon />
                </i>
                <div>
                  <h2>{name}</h2>
                  <small>{platform}</small>
                </div>
              </div>
              <p>{description}</p>
              <div className="plugin-actions">
                <a
                  href={`/downloads/${id}.zip`}
                  download
                  aria-label={`下载 ${name} ZIP`}
                >
                  <Download size={17} />
                  下载 ZIP
                </a>
                <Instructions steps={steps} />
              </div>
            </article>
          ),
        )}
      </div>
    </div>
  );
}

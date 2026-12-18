import { useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  Expand,
  X,
  NotebookPen,
  Shapes,
  Images,
} from "lucide-react";
import "./studio.css";
import { FilmFeature } from "./FilmFeature";
import { touchFeedback } from "./touchFeedback";

const categories = ["全部", "知识笔记", "视觉作品", "其他创作"] as const;
const assets = import.meta.glob<string>("./art/*.{png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});
const wallpapers = [
  { name: "横屏", file: "Warfarin-Landscape-SR", width: 2560, height: 1440 },
  { name: "竖屏", file: "Warfarin-Mobile-SR", width: 1440, height: 3168 },
].flatMap((item) => {
  const original = assets["./art/" + item.file + ".png"];
  const preview = assets["./art/" + item.file + ".webp"] ?? original;
  return original ? [{ ...item, original, preview }] : [];
});
type Wallpaper = (typeof wallpapers)[number];

function Artwork({ item }: { item: Wallpaper }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const title = "Warfarin · " + item.name;
  const download = (
    <a
      href={item.original}
      download={item.file + ".png"}
      aria-label={"下载" + title + "原图"}
    >
      <Download size={17} />
      原图
    </a>
  );
  return (
    <article>
      <button
        className="art-preview"
        {...touchFeedback}
        aria-label={"预览" + title}
        onClick={() => {
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        <img
          src={item.preview}
          width={item.width}
          height={item.height}
          alt={title + "壁纸"}
        />
        <Expand size={18} />
      </button>
      <div className="art-caption">
        <div>
          <h3>{title}</h3>
          <small>
            {item.width} × {item.height} · PNG
          </small>
        </div>
        {download}
      </div>
      <dialog
        ref={dialog}
        className="art-viewer"
        aria-label={title}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <span>{title}</span>
          {download}
          <button aria-label="关闭预览" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <img
          src={opened ? item.original : item.preview}
          style={{
            background:
              'url("' + item.preview + '") center / contain no-repeat',
          }}
          width={item.width}
          height={item.height}
          alt={title + "壁纸原图"}
        />
      </dialog>
    </article>
  );
}

export function Studio() {
  const [category, select] = useState<(typeof categories)[number]>("全部");
  const visual = category === "全部" || category === "视觉作品";
  const Icon =
    category === "知识笔记"
      ? NotebookPen
      : category === "其他创作"
        ? Shapes
        : Images;
  return (
    <div className="tools studio">
      <a className="back" href="#">
        <ArrowLeft size={17} />
        返回首页
      </a>
      <div className="studio-heading">
        <h1>创作空间</h1>
        <p>记录所学，分享所创。</p>
      </div>
      <div className="filters" role="group" aria-label="作品分类">
        {categories.map((name) => (
          <button
            key={name}
            aria-pressed={name === category}
            onClick={() => select(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div key={category} className="studio-content">
        {visual && <FilmFeature />}
        {visual && wallpapers.length ? (
          <div className="art-grid">
            {wallpapers.map((item) => (
              <Artwork key={item.file} item={item} />
            ))}
          </div>
        ) : (
          <div className="studio-empty">
            <Icon size={32} />
            <p>
              {category === "全部"
                ? "暂时还没有发布作品"
                : "暂时还没有发布" + category}
            </p>
            {category !== "全部" && (
              <button onClick={() => select("全部")}>查看全部</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

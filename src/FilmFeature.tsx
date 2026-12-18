import { Download, Film } from "lucide-react";

export function FilmFeature() {
  return (
    <article className="film-feature">
      <video
        controls
        playsInline
        preload="none"
        poster="/films/afterlight-cover.jpg"
        aria-label="Fallight · 余晖宣传短片"
        src="/films/afterlight-1080p.mp4"
      />
      <div className="film-caption">
        <div>
          <h3><Film size={19} /> Fallight · 余晖</h3>
          <small>网站宣传短片 · 1080p · 60 fps</small>
        </div>
        <a href="/films/afterlight-1080p.mp4" download="Fallight-Afterlight-1080p.mp4">
          <Download size={17} /> 下载
        </a>
      </div>
    </article>
  );
}

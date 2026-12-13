import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import {
  computeParams,
  criticalR,
  dampingKind,
  drawChart,
  overshoot,
  presets,
  settlingTime,
  type Chart,
  type Kind,
  type Simulation,
} from "./rlc";
import "./lab.css";

const initial: Simulation = {
  R: 2,
  L: 0.01,
  C: 0.0001,
  compare: false,
  envelope: true,
};
const kinds = Object.keys(presets) as Kind[];
const titles = {
  wave: "电容电压 · 阶跃响应",
  pole: "极点分布 · s 平面",
  energy: "储能分配",
};

function Plot({
  chart,
  state,
  dark,
}: {
  chart: Chart;
  state: Simulation;
  dark: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const paint = () => drawChart(canvas, chart, state, dark);
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    paint();
    return () => observer.disconnect();
  }, [chart, state, dark]);
  return <canvas ref={ref} role="img" aria-label={titles[chart]} />;
}

export function Lab({ dark }: { dark: boolean }) {
  const [state, set] = useState(initial);
  const { R, L, C, compare, envelope } = state;
  const { zeta, w0, f0 } = computeParams(R, L, C);
  const kind = dampingKind(zeta);
  const rc = criticalR(L, C);
  const ranges = [
    [
      "R",
      "电阻",
      "Ω",
      1,
      0.2,
      Math.max(100, Math.ceil(rc * 2.4), Math.ceil(R)),
      0.01,
      2,
    ],
    ["L", "电感", "mH", 1000, 1, 100, 0.5, 1],
    ["C", "电容", "µF", 1e6, 10, 500, 1, 0],
  ] as const;
  const values = [
    ["阻尼比 ζ", zeta.toFixed(3), ""],
    ["临界电阻", rc.toFixed(2), "Ω"],
    ["自然角频率 ω₀", w0.toFixed(0), "rad/s"],
    ["固有频率 f₀", f0.toFixed(1), "Hz"],
    ["超调量", (overshoot(zeta) * 100).toFixed(1), "%"],
    ["调节时间 (±2%)", (settlingTime(state) * 1000).toFixed(2), "ms"],
  ];
  const plot = (chart: Chart) => (
    <Plot chart={chart} state={state} dark={dark} />
  );
  return (
    <div className="tools rlc">
      <a href="#" className="back">
        <ArrowLeft size={17} />
        返回首页
      </a>
      <div className="lab-heading">
        <h1>实验室</h1>
        <h2>串联 RLC 模拟器</h2>
      </div>
      <div className="lab-grid">
        <article className="controls">
          <h3>
            电路参数
            <button onClick={() => set(initial)}>
              <RotateCcw size={14} />
              重置
            </button>
          </h3>
          <div className="presets">
            {kinds.map((k) => (
              <button
                key={k}
                className={k}
                aria-pressed={kind === k}
                onClick={() => set({ ...state, R: rc * presets[k].ratio })}
              >
                {presets[k].name}
              </button>
            ))}
          </div>
          {ranges.map(
            ([key, label, unit, factor, min, max, step, precision]) => {
              const value = state[key] * factor;
              const text = value.toFixed(precision) + " " + unit;
              return (
                <label className="range" key={key}>
                  {key} · {label}
                  <output>{text}</output>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    aria-label={label}
                    aria-valuetext={text}
                    onChange={(e) =>
                      set({ ...state, [key]: e.target.valueAsNumber / factor })
                    }
                  />
                </label>
              );
            },
          )}
          <div className="options">
            <label>
              <input
                type="checkbox"
                checked={compare}
                onChange={(e) => set({ ...state, compare: e.target.checked })}
              />
              对比三种阻尼
            </label>
            <label>
              <input
                type="checkbox"
                checked={envelope}
                disabled={kind !== "under"}
                onChange={(e) => set({ ...state, envelope: e.target.checked })}
              />
              衰减包络
            </label>
          </div>
        </article>
        <article className="wave">
          <h3>
            {titles.wave}
            <span className={kind}>
              {presets[kind].name} · ζ = {zeta.toFixed(3)}
            </span>
          </h3>
          {plot("wave")}
          {compare && (
            <div className="legend">
              {kinds.map((k) => (
                <span className={k} key={k}>
                  {presets[k].name} ζ=
                  {(k === kind ? zeta : presets[k].ratio).toFixed(2)}
                </span>
              ))}
            </div>
          )}
          <p>
            输入 1 V 阶跃。
            {kind === "under"
              ? "电阻低于临界值，电容电压围绕 1 V 振荡并逐渐稳定。"
              : kind === "crit"
                ? "电阻恰好等于临界值，电容电压在不超调的条件下最快趋近 1 V。"
                : "电阻高于临界值，电容电压单调上升，比临界阻尼时更慢。"}
          </p>
        </article>
        <article className="metrics">
          <h3>实时读数</h3>
          <dl>
            {values.map(([label, value, unit]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {value} <small>{unit}</small>
                </dd>
              </div>
            ))}
          </dl>
          <p>ω₀ = 1/√(LC)　 ζ = R / (2√(L/C))</p>
        </article>
        <article className="pole">
          <h3>{titles.pole}</h3>
          {plot("pole")}
          <p>虚线圆的半径为 ω₀。</p>
        </article>
        <article className="energy">
          <h3>{titles.energy}</h3>
          {plot("energy")}
          <div className="legend">
            <span className="crit">电容</span>
            <span className="inductor">电感</span>
            <span>总储能</span>
          </div>
        </article>
      </div>
    </div>
  );
}

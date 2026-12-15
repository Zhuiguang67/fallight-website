// 改编自《RLC 阻尼响应交互智慧课堂》。内部使用 Ω、H、F 和秒。
export type Circuit = { R: number; L: number; C: number };
export const presets = {
  under: { name: "欠阻尼", ratio: 0.35 },
  crit: { name: "临界阻尼", ratio: 1 },
  over: { name: "过阻尼", ratio: 2.4 },
};
export type Kind = keyof typeof presets;
export type Simulation = Circuit & { compare: boolean; envelope: boolean };
export type Chart = "wave" | "pole" | "energy";
/* =========================================================
   物理模型：串联 RLC 阶跃响应（输出取电容电压 v_C）
   L·C·v'' + R·C·v' + v = Vin
   ω₀ = 1/√(LC),  Z₀ = √(L/C),  ζ = R/(2Z₀)
   ========================================================= */

export function computeParams(R: number, L: number, C: number) {
  const w0 = 1 / Math.sqrt(L * C);
  const z0 = Math.sqrt(L / C);
  const zeta = R / (2 * z0);
  return { w0, zeta, z0, f0: w0 / (2 * Math.PI) };
}

/** 单位阶跃响应 v_C(t)，终值为 1 */
function stepResponse(t: number, R: number, L: number, C: number) {
  if (t < 0) return 0;
  const { w0, zeta: z } = computeParams(R, L, C);

  // 临界阻尼
  if (Math.abs(z - 1) < 1e-7) {
    return 1 - (1 + w0 * t) * Math.exp(-w0 * t);
  }
  // 过阻尼：两个不等负实根
  if (z > 1) {
    const sq = Math.sqrt(z * z - 1);
    const s1 = -w0 * (z - sq);
    const s2 = -w0 * (z + sq);
    // vC(0)=0, vC'(0)=0  ⇒  A=-s2/(s2-s1), B=s1/(s2-s1)
    const A = -s2 / (s2 - s1);
    const B = s1 / (s2 - s1);
    return 1 + A * Math.exp(s1 * t) + B * Math.exp(s2 * t);
  }
  // 欠阻尼：共轭复根
  const wd = w0 * Math.sqrt(1 - z * z);
  const alpha = z * w0;
  return (
    1 -
    Math.exp(-alpha * t) * (Math.cos(wd * t) + (alpha / wd) * Math.sin(wd * t))
  );
}

export function dampingKind(zeta: number): Kind {
  if (Math.abs(zeta - 1) < 1e-7) return "crit";
  return zeta < 1 ? "under" : "over";
}
export function criticalR(L: number, C: number) {
  return 2 * Math.sqrt(L / C);
}

/** 超调量（欠阻尼才 >0） */
export function overshoot(zeta: number) {
  if (zeta >= 1) return 0;
  return Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta));
}

// 欠阻尼时先定位最后一个超出 2% 误差带的极值，再在下一段单调区间二分。
// 临界及过阻尼时，直接在阶跃起点和慢极点的十个时间常数之间二分。
export function settlingTime({ R, L, C }: Circuit) {
  const { w0, zeta } = computeParams(R, L, C);
  let lo = 0,
    hi = 0;
  if (dampingKind(zeta) === "under") {
    const halfPeriod = Math.PI / (w0 * Math.sqrt(1 - zeta * zeta));
    lo = Math.floor(Math.log(50) / (zeta * w0 * halfPeriod)) * halfPeriod;
    hi = lo + halfPeriod;
  } else {
    hi = (10 * (zeta + Math.sqrt(Math.max(0, zeta * zeta - 1)))) / w0;
  }
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2;
    if (Math.abs(stepResponse(t, R, L, C) - 1) > 0.02) lo = t;
    else hi = t;
  }
  return hi;
}

function autoTimeScale(state: Simulation) {
  const { w0, zeta } = computeParams(state.R, state.L, state.C);
  // 限制极低阻尼时显示的周期数，接近临界时避免时间窗发散。
  const duration =
    zeta < 1
      ? Math.min(75, Math.max(8, 6 / zeta))
      : 8 * (zeta + Math.sqrt(zeta * zeta - 1));
  return Math.max(duration, state.compare ? 22 : 0) / w0;
}
function fitCanvas(cv: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1;
  const rect = cv.getBoundingClientRect();
  const W = Math.max(rect.width, 10);
  const H = Math.max(rect.height, 10);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }

  const ctx = cv.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H };
}

function hexA(hex: string, a: number) {
  const r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

export function drawChart(
  cv: HTMLCanvasElement,
  chart: Chart,
  state: Simulation,
  dark: boolean,
) {
  const { ctx, W, H } = fitCanvas(cv);
  ctx.clearRect(0, 0, W, H);
  // A resize can briefly leave the canvas too small for the plot margins.
  if (W <= 32 || H <= 32) return;
  const { w0, zeta } = computeParams(state.R, state.L, state.C);
  const kind = dampingKind(zeta);
  const palette = dark
    ? {
        under: "#75b9ff",
        crit: "#66d3a5",
        over: "#ffb659",
        inductor: "#b49bff",
        grid: "#293445",
        axis: "#506177",
        label: "#b2bbc9",
        panel: "#181e28",
      }
    : {
        under: "#2266b8",
        crit: "#08805f",
        over: "#ae550d",
        inductor: "#7953c3",
        grid: "#ebecef",
        axis: "#b7bdc5",
        label: "#635f59",
        panel: "#ffffff",
      };
  const color = palette[kind];
  const T = autoTimeScale(state);
  /** 坐标轴 + 网格；返回坐标映射函数 */
  function drawAxes(
    P: { x0: number; y0: number; w: number; h: number },
    xMax: number,
    yMax: number,
    ylabel: string,
  ) {
    const { x0, y0, w, h } = P;
    const nx = Math.min(8, Math.max(3, Math.floor(w / 60))),
      ny = 4;
    const xMin = 0,
      yMin = 0,
      xlabel = "t (ms)";
    const xf = (v: number) => x0 + ((v - xMin) / (xMax - xMin)) * w;
    const yf = (v: number) => y0 - ((v - yMin) / (yMax - yMin)) * h;

    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= nx; i++) {
      const v = xMin + ((xMax - xMin) * i) / nx;
      ctx.beginPath();
      ctx.moveTo(xf(v), y0 - h);
      ctx.lineTo(xf(v), y0);
      ctx.stroke();
    }
    for (let i = 0; i <= ny; i++) {
      const v = yMin + ((yMax - yMin) * i) / ny;
      ctx.beginPath();
      ctx.moveTo(x0, yf(v));
      ctx.lineTo(x0 + w, yf(v));
      ctx.stroke();
    }

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - h);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + w, y0);
    ctx.stroke();

    ctx.fillStyle = palette.label;
    ctx.font = "11px Consolas,monospace";
    ctx.textAlign = "center";
    const span = xMax - xMin;
    const xDec = span >= 100 ? 0 : span >= 10 ? 1 : 2;
    for (let i = 0; i <= nx; i++) {
      const v = xMin + (span * i) / nx;
      ctx.fillText(String(Number(v.toFixed(xDec))), xf(v), y0 + 14);
    }
    ctx.textAlign = "right";
    for (let i = 0; i <= ny; i++) {
      const v = yMin + ((yMax - yMin) * i) / ny;
      ctx.fillText(String(Number(v.toFixed(2))), x0 - 6, yf(v) + 3.5);
    }

    ctx.fillStyle = palette.label;
    ctx.font = '11px "PingFang SC",sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(xlabel, x0 + w / 2, y0 + 30);

    // 纵轴标题：整体旋转 −90°，在左侧垂直居中（坐标轴标题的常规写法）
    ctx.save();
    ctx.translate(13, y0 - h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.label;
    ctx.fillText(ylabel, 0, 0);
    ctx.restore();
    ctx.textBaseline = "alphabetic";

    return { xf, yf };
  }

  if (chart === "wave") {
    const tMaxMs = T * 1000;

    const Mp = overshoot(zeta);
    const yMax = Math.max(
      1.15,
      1 + Mp + 0.12,
      state.compare ? 1.45 : 0,
      state.envelope && kind === "under" ? 2 : 0,
    );

    const P = { x0: 58, y0: H - 42, w: W - 58 - 20, h: H - 42 - 20 };
    const { xf, yf } = drawAxes(P, tMaxMs, yMax, "电容电压 (V)");

    // 终值参考线
    ctx.strokeStyle = "rgba(139,152,169,.4)";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(xf(0), yf(1));
    ctx.lineTo(xf(tMaxMs), yf(1));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.label;
    ctx.font = "11px Consolas";
    ctx.textAlign = "left";
    ctx.fillText("终值 1.0", xf(tMaxMs) - 52, yf(1) - 5);

    // 对比曲线
    if (state.compare) {
      const zcR = criticalR(state.L, state.C);

      for (const key of Object.keys(presets) as Kind[]) {
        if (key === kind) continue;
        const o = {
          R: zcR * presets[key].ratio,
          color: hexA(palette[key], 0.7),
        };
        ctx.beginPath();
        ctx.strokeStyle = o.color;
        ctx.lineWidth = 1.4;
        for (let i = 0; i <= 400; i++) {
          const t = (i / 400) * T;
          const x = xf(t * 1000),
            y = yf(stepResponse(t, o.R, state.L, state.C));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // 衰减包络
    if (state.envelope && kind === "under") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(P.x0, P.y0 - P.h, P.w, P.h);
      ctx.clip();
      const amplitude = 1 / Math.sqrt(1 - zeta * zeta);
      ctx.strokeStyle = hexA(palette.under, 0.5);
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      for (const sign of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const t = (i / 300) * T;
          const env = 1 + sign * amplitude * Math.exp(-zeta * w0 * t);
          const x = xf(t * 1000),
            y = yf(env);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 主曲线
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    for (let i = 0; i <= 600; i++) {
      const t = (i / 600) * T;
      const x = xf(t * 1000),
        y = yf(stepResponse(t, state.R, state.L, state.C));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 峰值标记
    if (kind === "under") {
      const tp = Math.PI / (w0 * Math.sqrt(1 - zeta * zeta));
      const vp = 1 + Mp;
      if (Mp > 0.0005 && tp <= T && vp <= yMax) {
        const px = xf(tp * 1000),
          py = yf(vp);
        ctx.strokeStyle = hexA(color, 0.45);
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, yf(1));
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.panel;
        ctx.fill();
        ctx.strokeStyle = palette.label;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const label = `超调 ${(Mp * 100).toFixed(1)}%`;
        ctx.font = "bold 11px Consolas,monospace";
        const lw = ctx.measureText(label).width;
        const lx = Math.min(px + 10, P.x0 + P.w - lw - 8);
        const ly = py + 20;
        ctx.fillStyle = palette.panel;
        ctx.fillRect(lx - 4, ly - 10, lw + 8, 15);
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(label, lx, ly);
      }
    }
  } else if (chart === "pole") {
    // 实轴跨度自适应：过阻尼时快根可能跑得很远
    let spanX = 1.45,
      spanY = 1.35;
    if (kind === "over") {
      const sq = Math.sqrt(zeta * zeta - 1);
      spanX = Math.max(1.45, (zeta + sq) * 1.18);
    }
    const cx = 40 + (W - 80) * 0.5;
    const cy = H / 2 + 4;
    const sx = Math.min((W - 32) / (2 * spanX), (H - 32) / (2 * spanY));
    const sy = sx;

    // 半径 ω₀ 的参考圆
    const rPix = sx * 1;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, rPix, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 坐标轴
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - sx * spanX, cy);
    ctx.lineTo(cx + sx * spanX, cy);
    ctx.moveTo(cx, cy - sy * spanY);
    ctx.lineTo(cx, cy + sy * spanY);
    ctx.stroke();

    ctx.fillStyle = palette.label;
    ctx.font = "11px Consolas";
    ctx.textAlign = "left";
    ctx.fillText("Re", cx + sx * spanX - 16, cy - 6);
    ctx.fillText("Im", cx + 6, cy - sy * spanY + 12);
    ctx.textAlign = "center";
    ctx.fillText("0", cx, cy + 14);
    if (kind !== "over" && cx - rPix > 26) {
      ctx.fillText("−ω₀", cx - rPix, cy + 14);
    }

    const drawPoleDot = (px: number, py: number) => {
      ctx.beginPath();
      ctx.arc(cx + px * sx, cy - py * sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = palette.panel;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + px * sx - 9, cy - py * sy);
      ctx.lineTo(cx + px * sx + 9, cy - py * sy);
      ctx.moveTo(cx + px * sx, cy - py * sy - 9);
      ctx.lineTo(cx + px * sx, cy - py * sy + 9);
      ctx.stroke();
    };

    if (kind === "under") {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const sig = -zeta * w0;
      drawPoleDot(sig / w0, wd / w0);
      drawPoleDot(sig / w0, -wd / w0);
      ctx.strokeStyle = hexA(color, 0.35);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (sig / w0) * sx, cy - (wd / w0) * sy);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (kind === "crit") {
      drawPoleDot(-1, 0);
      ctx.fillStyle = color;
      ctx.font = '10px "PingFang SC",sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("二重根", cx - rPix, cy - 18);
    } else {
      const sq = Math.sqrt(zeta * zeta - 1);
      const s1 = -(zeta - sq),
        s2 = -(zeta + sq);
      drawPoleDot(s1, 0);
      drawPoleDot(s2, 0);
      ctx.font = "9.5px Consolas";
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillText(`慢根 ${s1.toFixed(2)}ω₀`, cx + s1 * sx, cy + 27);
      if (cx + s2 * sx > 46) {
        ctx.fillText(`快根 ${s2.toFixed(2)}ω₀`, cx + s2 * sx, cy - 19);
      }
    }
  } else {
    const N = 600;
    const dt = T / N;
    const vList = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++)
      vList[i] = stepResponse(i * dt, state.R, state.L, state.C);
    const iList = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const a = vList[Math.max(0, i - 1)],
        b = vList[Math.min(N, i + 1)];
      const h = dt * (i === 0 || i === N ? 1 : 2);
      iList[i] = (state.C * (b - a)) / h; // i_L = C·dv_C/dt
    }

    // 以“电容终值储能”为 1；欠阻尼时峰值会超过它，y 轴按实际峰值自适应
    const Eref = 0.5 * state.C;
    const EC = (i: number) => (0.5 * state.C * vList[i] * vList[i]) / Eref;
    const EL = (i: number) => (0.5 * state.L * iList[i] * iList[i]) / Eref;

    let peak = 0;
    for (let i = 0; i <= N; i++)
      peak = Math.max(peak, EC(i), EL(i), EC(i) + EL(i));
    const yMax = Math.max(1.15, peak * 1.08);

    const P = { x0: 54, y0: H - 44, w: W - 54 - 24, h: H - 44 - 20 };
    const { xf, yf } = drawAxes(P, T * 1000, yMax, "归一化储能");

    const drawCurve = (
      getter: (i: number) => number,
      color: string,
      lw: number,
      dash?: number[],
    ) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      if (dash) ctx.setLineDash(dash);
      for (let i = 0; i <= N; i++) {
        const v = Math.max(0, Math.min(yMax, getter(i)));
        const x = xf(i * dt * 1000),
          y = yf(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (dash) ctx.setLineDash([]);
    };

    drawCurve((i) => EC(i) + EL(i), palette.label, 1.2, [4, 4]);
    drawCurve(EC, palette.crit, 2.2);
    drawCurve(EL, palette.inductor, 2.2);
  }
}

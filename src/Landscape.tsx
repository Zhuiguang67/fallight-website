import { useEffect, useRef } from "react";
export function Landscape({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    let seed = 29;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    c.setTransform(2, 0, 0, 2, 0, 0);
    const sky = c.createRadialGradient(824, 204, 35, 824, 204, 520);
    const colors = dark
      ? ["#9693b4", "#414568", "#202941", "#121924"]
      : ["#fff1bc", "#ffd7ac", "#ffe6d3", "#fff9ee"];
    colors.forEach((v, i) => sky.addColorStop([0, 0.27, 0.68, 1][i], v));
    c.fillStyle = sky;
    c.fillRect(0, 0, 1120, 400);
    c.fillStyle = dark ? "#fffbea" : "#fffdf0";
    c.beginPath();
    c.arc(824, 166, 56, 0, 7);
    c.fill();
    for (let i = 0; i < 130; i++) {
      c.fillStyle = "rgba(255,255,255,.34)";
      c.fillRect(
        500 + random() * 620,
        random() * 220,
        dark ? 1 : random() * 82,
        random() * 1.8,
      );
    }
    const hills = dark
      ? ["#666686", "#484e72", "#343c5d", "#222d48", "#101c30"]
      : ["#f6be94", "#e99e78", "#c67f66", "#895960", "#44394a"];
    hills.forEach((color, i) => {
      c.fillStyle = color;
      let noise = 0;
      for (let x = 0; x < 1120; x++) {
        noise = noise * 0.96 + random() * 3 - 1.5;
        const y =
          225 +
          40 * i +
          Math.sin(x * 0.018 + i * 2) * 14 +
          Math.sin(x * 0.043 + i) * 4 +
          noise -
          Math.abs(x - 805) * (0.19 + i * 0.076) +
          i * 13;
        c.fillRect(x, y, 1.2, 400 - y);
        if (i >= 2 && random() < 0.35) {
          const h = (3 + random() ** 3 * 36) * (i - 1) * 0.4;
          for (let j = 0; j < 4; j++) {
            const w = h * (0.07 + j * 0.025),
              top = y - h + j * h * 0.18;
            c.beginPath();
            c.moveTo(x, top);
            c.lineTo(x - w, top + h * 0.5);
            c.lineTo(x + w, top + h * 0.5);
            c.fill();
          }
        }
      }
    });
    c.strokeStyle = dark ? "#fff" : "#673e35";
    c.lineWidth = 1.6;
    for (const [x, y] of [
      [675, 127],
      [704, 106],
      [725, 130],
      [933, 76],
      [954, 65],
    ]) {
      c.beginPath();
      c.moveTo(x - 8, y - 4);
      c.quadraticCurveTo(x - 2, y - 3, x, y + 1);
      c.quadraticCurveTo(x + 2, y - 4, x + 8, y - 6);
      c.stroke();
    }
    const pixels = c.getImageData(0, 0, 2240, 800);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = (random() - 0.5) * 15;
      for (let j = 0; j < 3; j++) pixels.data[i + j] += n;
    }
    c.putImageData(pixels, 0, 0);
  }, [dark]);
  return <canvas ref={ref} width="2240" height="800" aria-hidden="true" />;
}

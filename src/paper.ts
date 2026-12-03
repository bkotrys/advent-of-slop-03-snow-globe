// Printed contour lines and a few stars on the night-green postcard.
export function printPaper(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    let seed = 412;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    ctx.fillStyle = '#e8d6a5';
    for (let i = 0; i < (width * height) / 1700; i++) {
      const x = random() * width;
      const y = random() * height;
      ctx.globalAlpha = 0.16 + random() * 0.4;
      const radius = 0.45 + random() * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    const stars = [
      [0.39, 0.19, 3.2],
      [0.49, 0.14, 2.2],
      [0.91, 0.7, 3],
      [0.46, 0.71, 3.7],
      [0.94, 0.38, 2],
      [0.32, 0.89, 2],
      [0.12, 0.13, 2],
    ];
    ctx.globalAlpha = 0.8;
    for (const [sx, sy, r] of stars as [number, number, number][]) {
      const x = sx * width,
        y = sy * height;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.4);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r * 1.4);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r * 1.4);
      ctx.fill();
    }
    ctx.globalAlpha = 0.17;
    ctx.strokeStyle = '#a6b69a';
    ctx.lineWidth = 0.8;
    for (let ridge = 0; ridge < 17; ridge++) {
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = i / 160;
        const y =
          height * (1.13 - 0.1 * Math.sin(x * 8.4 + 1.7) - 0.035 * Math.cos(x * 17.5)) -
          ridge * 4.7 +
          Math.sin(x * 13 + ridge * 0.12) * ridge * 0.95;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(x * width, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  new ResizeObserver(draw).observe(canvas);
  draw();
}

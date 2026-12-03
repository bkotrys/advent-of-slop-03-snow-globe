export async function savePostcard(
  globe: HTMLCanvasElement,
  quote: string,
  shakes: number,
  forecast: string,
  stamps: string[],
) {
  const card = document.createElement('canvas');
  card.width = 1600;
  card.height = 1000;
  const ctx = card.getContext('2d')!;
  ctx.fillStyle = '#f5efdd';
  ctx.fillRect(0, 0, 1600, 1000);
  ctx.save();
  ctx.beginPath();
  ctx.rect(17, 17, 1566, 966);
  ctx.clip();
  for (let x = -1000; x < 2600; x += 68) {
    ctx.strokeStyle = (x + 1000) % 136 === 0 ? '#a55a43' : '#597b66';
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 760, 1000);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#f5efdd';
  ctx.fillRect(27, 27, 1546, 946);
  const sky = ctx.createLinearGradient(0, 0, 1500, 800);
  sky.addColorStop(0, '#193f35');
  sky.addColorStop(1, '#477061');
  ctx.fillStyle = sky;
  ctx.fillRect(33, 33, 1534, 785);
  ctx.fillStyle = '#e4e0c6';
  for (let i = 0; i < 140; i++) {
    const x = 45 + ((i * 1097) % 1509),
      y = 43 + ((i * 499) % 754);
    ctx.globalAlpha = 0.35 + (i % 4) * 0.12;
    ctx.beginPath();
    ctx.arc(x, y, 0.9 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('LOWER SILESIA, POLAND', 100, 147);
  ctx.fillStyle = '#eec391';
  ctx.font = 'italic 58px "DM Serif Text", Georgia';
  ctx.fillText('Greetings from', 98, 283);
  ctx.fillStyle = '#fff3d8';
  ctx.font = '150px "DM Serif Text", Georgia';
  ctx.fillText('Kudowa-', 92, 440);
  ctx.fillText('Zdrój', 92, 583);
  ctx.font = '500 23px "DM Sans", sans-serif';
  ctx.fillText('Park Zdrojowy · December 2026', 100, 690);
  ctx.font = '500 19px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#efc28a';
  ctx.fillText(
    'FORECAST / ' + ({ ducks: 'RUBBER DUCKS', pierogi: 'PIEROGI', snow: 'SNOW' }[forecast] ?? 'SNOW'),
    100,
    736,
  );
  if (stamps.length) {
    ctx.fillStyle = '#eee6cb';
    ctx.font = 'italic 22px "DM Serif Text", Georgia';
    ctx.fillText(stamps.join('  ·  '), 100, 776, 640);
  }
  ctx.drawImage(globe, 717, 51, 775, 775);
  ctx.fillStyle = '#4f6857';
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillText('THE PARK CARETAKER', 78, 871);
  ctx.fillStyle = '#233e34';
  ctx.font = 'italic 37px "DM Serif Text", Georgia';
  ctx.fillText(quote, 76, 927, 1160);
  ctx.textAlign = 'right';
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillText('SHAKES', 1514, 871);
  ctx.font = '42px "DM Serif Text", Georgia';
  ctx.fillText(String(shakes).padStart(2, '0'), 1514, 929);
  const blob = await new Promise<Blob>((resolve, reject) =>
    card.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('Postcard export failed'))),
      'image/png',
    ),
  );
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = 'Greetings-from-Kudowa-Zdroj.png';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

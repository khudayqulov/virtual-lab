import { biology } from '../core/Sandbox.js';

export async function loadAtlas() {
  const images = {};
  await Promise.all(
    ['heart', 'frog'].map(async (key) => {
      const img = new Image();
      img.src = key === 'frog' ? './assets/atlas.png' : './assets/heart.webp';
      await img.decode();
      images[key] = img;
    }),
  );
  return images;
}

// Paint a model at a consistent scale for both the bench and the movable magnifier.
export function specimen(c, a, images, zoom = 1, focus = [0.5, 0.5]) {
  const w = c.canvas.width;
  c.save();
  c.fillStyle = '#102736';
  c.fillRect(0, 0, w, w);
  c.translate(w / 2, w / 2);
  c.scale((zoom * w) / 400, (zoom * w) / 400);
  c.translate((0.5 - focus[0]) * 400, (0.5 - focus[1]) * 400);
  const disc = (x, y, r, col) => {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = col;
    c.fill();
  };
  const line = (x, y, tx, ty, color, size) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tx, ty);
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  };
  const metric = biology(a);
  if (images?.[a.key]) {
    const img = images[a.key],
      i = a.key === 'frog' ? a.value - 1 : 0,
      s = img.naturalWidth / (a.key === 'frog' ? 2 : 1);
    c.drawImage(img, (i % 2) * s, Math.floor(i / 2) * s, s, s, -200, -200, 400, 400);
  } else if (a.key === 'eye') {
    disc(0, 0, 181, '#edf4fa');
    const iris = c.createRadialGradient(0, 0, 20, 0, 0, 140);
    iris.addColorStop(0, '#7d4b23');
    iris.addColorStop(0.62, '#419b96');
    iris.addColorStop(1, '#092734');
    disc(0, 0, 140, iris);
    for (let i = 0; i < 290; i++) {
      c.rotate((2 * Math.PI) / 290);
      line(
        0,
        34,
        Math.sin(i) * 9,
        120 + 10 * Math.cos(i * 19),
        i % 2 ? '#cfdf923a' : '#0d272655',
        1 + (i % 3),
      );
    }
    disc(0, 0, metric.value * 11.5, '#03090d');
    disc(-47, -44, 17, '#ffffffdb');
    disc(-20, -63, 7, '#ffffff9a');
  } else if (a.key === 'leaf') {
    c.rotate(0.45);
    const green = Math.round(80 + metric.value * 1.5);
    const fill = c.createLinearGradient(-114, 0, 115, 0);
    fill.addColorStop(0, '#aeb539');
    fill.addColorStop(0.5, 'rgb(41,' + green + ',47)');
    fill.addColorStop(1, '#125935');
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(0, -189);
    c.bezierCurveTo(-208, 1, -90, 122, 0, 144);
    c.bezierCurveTo(131, 110, 139, -30, 0, -189);
    c.fill();
    line(0, 185, 0, -171, '#cae890', 6);
    for (const sign of [-1, 1])
      for (let i = 0; i < 8; i++)
        line(0, 120 - i * 31, sign * (46 + 49 * Math.sin((i + 1) * 0.41)), 69 - i * 31, '#b0df7e', 3);
  } else if (a.key === 'lungs') {
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const tissue = c.createLinearGradient(0, -135, 150, 140);
      tissue.addColorStop(0, '#ffb598');
      tissue.addColorStop(1, '#ac314c');
      c.fillStyle = tissue;
      c.beginPath();
      c.moveTo(18, 95);
      c.bezierCurveTo(4, -214, 112, -211, 163, 50);
      c.bezierCurveTo(196, 230, 100, 125, 18, 147);
      c.fill();
      line(0, -36, 76, 21, '#dfebe1', 15);
      for (let i = 0; i < 5; i++) {
        const x = 50 + i * 17,
          y = -83 + i * 46;
        line(76, 21, x, y, '#fcf0e5', 7);
        line(x, y, x + 17, y - 13, '#ffe8cd', 4);
      }
      c.restore();
    }
    line(0, -178, 0, -36, '#c0d4d5', 24);
    for (let i = 0; i < 10; i++) line(-12, -170 + i * 13, 12, -170 + i * 13, '#edf2e8', 5);
  } else {
    c.fillStyle = '#92ebdc';
    c.font = 'bold 36px sans-serif';
    c.textAlign = 'center';
    c.fillText(metric.title, 0, 0);
  }
  c.restore();
}

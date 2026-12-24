import { print } from './Glassware.js';
import { table } from '../core/LabWalk.js';
import { tr } from '../core/Experiments.js';

function randomizer() {
  let n = 633;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function floorMap() {
  return print(1590, 1260, (c) => {
    const rand = randomizer();
    c.fillStyle = '#879195';
    c.fillRect(0, 0, 1590, 1260);
    for (let x = 0; x < 1590; x += 106)
      for (let y = 0; y < 1260; y += 105) {
        c.fillStyle = 'hsl(196 10% ' + (70 + rand() * 4) + '%)';
        c.fillRect(x + 1, y + 1, 105, 104);
      }
    for (let i = 0; i < 65000; i++) {
      c.fillStyle = rand() > 0.5 ? '#e5e5e580' : '#25343f44';
      c.fillRect(rand() * 1590, rand() * 1260, rand() * 3, rand() * 2);
    }
    c.save();
    c.transform(1, 0.32, 0, 1, 0, -520);
    const sun = c.createLinearGradient(0, 0, 1180, 0);
    sun.addColorStop(0, '#fff9eecf');
    sun.addColorStop(1, '#fff1cf20');
    c.fillStyle = sun;
    c.filter = 'blur(5px)';
    for (let i = 0; i < 6; i++)
      for (const [x, w] of [
        [230, 756],
        [1003, 236],
      ])
        c.fillRect(x, 280 + 182 * i, w, 166);
    c.restore();
    function shadow(x, z, w, d, blur) {
      c.filter = 'blur(' + blur + 'px)';
      c.fillStyle = '#0d1b27a6';
      c.fillRect((5.3 + x - w / 2) * 150, (4.2 + z - d / 2) * 150, w * 150, d * 150);
    }
    for (const blur of [54, 11]) {
      shadow(table.x + 0.05, table.z, 3.04, 1.48, blur);
      shadow(-1.91, -3.93, 2.8, 0.84, blur);
      for (const dir of [-1, 1]) {
        shadow(dir * 5.21, 0, 1.43, 8.4, blur);
        shadow(0, dir * 4.27, 10.6, 0.25, blur);
      }
    }
  });
}
export function timber() {
  return print(512, 512, (c) => {
    const rand = randomizer();
    c.fillStyle = '#c79f72';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2100; i++) {
      const x = rand() * 512;
      c.strokeStyle = rand() < 0.5 ? '#583c2112' : '#fff3d411';
      c.lineWidth = rand() * 2;
      c.beginPath();
      c.moveTo(x, -1);
      c.bezierCurveTo(x + 5, 230, x - 5, 370, x, 513);
      c.stroke();
    }
  });
}
export function panorama() {
  return print(1536, 512, (c) => {
    const rand = randomizer();
    const sky = c.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, '#98cbf3');
    sky.addColorStop(0.63, '#fcffff');
    sky.addColorStop(1, '#c9e5ee');
    c.fillStyle = sky;
    c.fillRect(0, 0, 1536, 512);
    for (let i = 0; i < 25; i++) {
      const x = rand() * 1536,
        y = 205 + rand() * 130;
      c.fillStyle = '#dce6e6';
      c.fillRect(x, y, 126, 300);
      c.fillStyle = '#9bb5bf';
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 8; k++) c.fillRect(x + 7 + j * 24, y + 18 + k * 28, 15, 18);
    }
    for (let n = 0; n < 32; n++) {
      const x = rand() * 1536,
        y = 290 + rand() * 224;
      c.fillStyle = '#7d8673';
      c.fillRect(x, y, 10, 252);
      for (let i = 0; i < 440; i++) {
        const a = rand() * 6.28,
          r = Math.sqrt(rand()) * 98;
        c.fillStyle =
          'hsla(' +
          (73 + rand() * 68) +
          ' 33% ' +
          (62 + rand() * 20 - (r * Math.sin(a)) / 9) +
          '% / .64)';
        c.beginPath();
        c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, rand() * 14, 0, 6.3);
        c.fill();
      }
    }
    c.filter = 'blur(4px)';
    c.drawImage(c.canvas, 0, 0);
  });
}
export function mural(subject, accent, title) {
  const index = ['chem', 'phys', 'bio'].indexOf(subject);
  return print(1280, 560, (c) => {
    c.fillStyle = '#142b36';
    c.fillRect(0, 0, 1280, 560);
    c.fillStyle = '#d6f4ff28';
    for (let x = 0; x < 1280; x += 24) for (let y = 0; y < 560; y += 24) c.fillRect(x, y, 2, 2);
    c.fillStyle = accent;
    c.fillRect(73, 77, 56, 10);
    c.font = 'bold 25px monospace';
    c.fillText('V I R T U A L   L A B    /    0' + (index + 1), 73, 139);
    c.fillStyle = '#fff';
    c.font = 'bold 106px sans-serif';
    c.fillText(title, 65, 258, 540);
    c.fillStyle = '#c8e1ea';
    c.font = '38px monospace';
    c.fillText(
      ['H₂O  ·  104.5°', 'U = I × R', tr('O‘simlik hujayrasi', 'Растительная клетка')][index],
      75,
      378,
    );
    c.strokeStyle = accent;
    c.lineWidth = 7;
    function circle(x, y, r, fill) {
      c.beginPath();
      c.arc(x, y, r, 0, 6.29);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      } else c.stroke();
    }
    if (subject === 'chem') {
      c.beginPath();
      c.moveTo(720, 342);
      c.lineTo(920, 187);
      c.lineTo(1120, 342);
      c.stroke();
      for (const x of [720, 1120]) {
        circle(x, 342, 55, '#def6ff');
        circle(x, 342, 71);
      }
      circle(920, 187, 92, accent);
      circle(920, 187, 111);
      c.beginPath();
      c.arc(920, 187, 185, 0.73, 2.41);
      c.stroke();
    } else if (subject === 'phys') {
      c.strokeRect(703, 133, 410, 286);
      c.fillStyle = '#142b36';
      c.fillRect(684, 226, 46, 98);
      c.fillStyle = '#fff';
      c.fillRect(630, 251, 152, 8);
      c.fillRect(664, 291, 84, 8);
      circle(1113, 277, 73, '#142b36');
      circle(1113, 277, 73);
      c.beginPath();
      c.moveTo(1061, 225);
      c.lineTo(1165, 329);
      c.moveTo(1165, 225);
      c.lineTo(1061, 329);
      c.stroke();
    } else {
      c.beginPath();
      c.roundRect(698, 92, 438, 376, 72);
      c.stroke();
      c.beginPath();
      c.roundRect(714, 108, 406, 344, 63);
      c.stroke();
      circle(827, 289, 72);
      circle(827, 289, 33, accent);
      for (const x of [802, 936, 1052])
        for (const y of [163, 404]) {
          c.beginPath();
          c.ellipse(x, y, 41, 19, 0.32, 0, 6.29);
          c.stroke();
        }
      c.beginPath();
      c.ellipse(1011, 286, 79, 70, 1, 0, 6.29);
      c.fillStyle = accent;
      c.fill();
    }
  });
}

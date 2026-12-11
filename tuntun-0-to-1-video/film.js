const W = 1920;
const H = 1080;
const DURATION = 14.4;
const FPS = 60;
const canvas = document.querySelector('#film');
const ctx = canvas.getContext('2d', { alpha: false });

const paper = '#f8f8f6';
const ink = '#191a1d';
const gray = '#777980';
const violet = '#6554ed';
const green = '#24a77c';

function clamp(v) { return Math.max(0, Math.min(1, v)); }
function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
function out(v) { v = clamp(v); return 1 - (1 - v) ** 3; }
function smoother(v) { v = clamp(v); return v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2; }

function drawText(str, x, y, size, color = ink, weight = 600, align = 'center', tracking = -2) {
  ctx.font = `${weight} ${size}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking}px`;
  ctx.fillText(str, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function background() {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  const wash = ctx.createRadialGradient(960, 720, 20, 960, 720, 690);
  wash.addColorStop(0, 'rgba(227,224,255,.28)');
  wash.addColorStop(.62, 'rgba(238,237,250,.12)');
  wash.addColorStop(1, 'rgba(248,248,246,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
}

function liftText(str, y, size, color, progress, { weight = 620, tracking = -2 } = {}) {
  const p = out(progress);
  ctx.save();
  ctx.globalAlpha *= p;
  ctx.filter = `blur(${(1 - p) * 10}px)`;
  const rise = (1 - p) * 24;
  const s = .988 + .012 * p;
  ctx.translate(W / 2, y + rise);
  ctx.scale(s, s);
  drawText(str, 0, 0, size, color, weight, 'center', tracking);
  ctx.restore();
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBlock(x, y, w, h, color, depth = 24, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(29,25,74,.12)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 16;
  const side = ctx.createLinearGradient(-w / 2, 0, w / 2, h);
  side.addColorStop(0, color);
  side.addColorStop(1, '#aaa0fa');
  roundedRect(-w / 2, -h / 2 + depth * .5, w, h, 22);
  ctx.fillStyle = side;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + depth * .5);
  ctx.lineTo(-w / 2 + depth, -h / 2 - depth * .5);
  ctx.lineTo(w / 2 + depth, -h / 2 - depth * .5);
  ctx.lineTo(w / 2, -h / 2 + depth * .5);
  ctx.closePath();
  const top = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 + depth);
  top.addColorStop(0, '#fff'); top.addColorStop(1, '#ddd9ff');
  ctx.fillStyle = top; ctx.fill();
  ctx.restore();
}

function drawCoin(x, y, radius, color, rotate = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotate);
  ctx.shadowColor = 'rgba(29,25,74,.16)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 11;
  ctx.beginPath(); ctx.ellipse(0, 8, radius, radius * .76, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c6bcff'; ctx.fill();
  ctx.shadowColor = 'transparent';
  const g = ctx.createLinearGradient(-radius, -radius, radius, radius);
  g.addColorStop(0, '#fff'); g.addColorStop(.45, '#d9d3ff'); g.addColorStop(1, violet);
  ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .76, 0, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, radius * .67, radius * .49, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawTag(text, x, y, seconds, delay, color = violet) {
  const p = out((seconds - delay) / .48);
  if (!p) return;
  ctx.save(); ctx.globalAlpha *= p;
  const bob = Math.sin(seconds * 1.7 + delay * 4) * 4;
  ctx.translate(x, y + bob + (1 - p) * 12);
  ctx.rotate(Math.sin(seconds * .8 + delay) * .025);
  ctx.shadowColor = 'rgba(20,20,50,.09)'; ctx.shadowBlur = 17; ctx.shadowOffsetY = 8;
  roundedRect(-82, -23, 164, 46, 12); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.arc(-59, 0, 4, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  drawText(text, 8, 1, 17, '#62636a', 540, 'center', -.2);
  ctx.restore();
}

function drawSculpture(seconds, scene) {
  const entrance = out(seconds / .75);
  if (!entrance) return;
  const bob = Math.sin(seconds * 1.25) * 8;
  ctx.save(); ctx.globalAlpha *= entrance;
  ctx.translate(0, (1 - entrance) * 24);

  // Soft pool of light grounds the floating, investment-inspired sculpture.
  const shadow = ctx.createRadialGradient(960, 780 + bob, 10, 960, 780 + bob, 285);
  shadow.addColorStop(0, 'rgba(83,66,205,.14)'); shadow.addColorStop(1, 'rgba(83,66,205,0)');
  ctx.fillStyle = shadow; ctx.beginPath(); ctx.ellipse(960, 785 + bob, 290, 88, 0, 0, Math.PI * 2); ctx.fill();

  // Stepping forms represent a first move becoming a larger journey.
  const build = out((seconds - .1) / 1.05);
  drawBlock(820, 738 + bob, 126 * build, 92 * build, '#d8d3ff', 18, -.055);
  drawBlock(960, 684 + bob, 158 * build, 110 * build, '#bab1ff', 22, .018);
  drawBlock(1100, 626 + bob, 180 * build, 128 * build, '#8d80f4', 24, -.015);
  drawCoin(1110 + Math.sin(seconds * .8) * 5, 526 + bob - Math.sin(seconds * 1.35) * 8, 58, violet, seconds * .18);

  // A discreet orbit keeps the object alive while staying calm and legible.
  ctx.beginPath(); ctx.ellipse(960, 640 + bob, 282, 154, -.15, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = 'rgba(101,84,237,.13)'; ctx.lineWidth = 2; ctx.stroke();
  const orbit = seconds * .42 + (scene * .8);
  const ox = 960 + Math.cos(orbit) * 282;
  const oy = 640 + bob + Math.sin(orbit) * 154;
  const glint = ctx.createRadialGradient(ox, oy, 0, ox, oy, 16);
  glint.addColorStop(0, 'rgba(255,255,255,.95)'); glint.addColorStop(.3, 'rgba(149,139,255,.85)'); glint.addColorStop(1, 'rgba(149,139,255,0)');
  ctx.fillStyle = glint; ctx.beginPath(); ctx.arc(ox, oy, 16, 0, Math.PI * 2); ctx.fill();

  if (scene === 0 || scene === 1 || scene === 3) {
    drawTag('start small', 710, 591, seconds, .3);
    drawTag('build steadily', 1218, 749, seconds, .62, green);
  } else if (scene === 2) {
    drawTag('learn', 738, 674, seconds, .15);
    drawTag('choose', 1190, 564, seconds, .42, green);
    drawTag('take a first step', 920, 827, seconds, .75);
  }
  ctx.restore();
}

function sceneOne(local) {
  liftText('Your first investment', 184, 78, ink, local / .55, { tracking: -3.4 });
  liftText('should feel clear.', 276, 78, ink, (local - .14) / .62, { tracking: -3.4 });
  liftText('A more guided way to begin.', 365, 25, gray, (local - .37) / .55, { weight: 470, tracking: -.3 });
}
function sceneTwo(local) {
  liftText('Confidence', 198, 98, violet, (local - .02) / .56, { tracking: -4.4 });
  liftText('starts with a first step.', 297, 55, ink, (local - .2) / .63, { tracking: -2.1, weight: 570 });
}
function sceneThree(local) {
  liftText('Learn what matters.', 169, 73, ink, local / .53, { tracking: -3.2 });
  liftText('Make sense of your options.', 260, 48, violet, (local - .17) / .55, { tracking: -1.6, weight: 570 });
}
function sceneFour(local) {
  liftText('From intent', 190, 83, ink, local / .55, { tracking: -3.4 });
  liftText('to a first transaction.', 286, 73, ink, (local - .16) / .63, { tracking: -3.1 });
  liftText('One connected investing journey.', 378, 25, gray, (local - .4) / .55, { tracking: -.3, weight: 470 });
}
function sceneFive(local) {
  liftText('Tuntun', 164, 98, ink, (local - .04) / .55, { tracking: -5 });
  liftText('0 → 1', 267, 68, violet, (local - .2) / .55, { tracking: -2 });
  liftText('A first investing journey, designed with guidance.', 357, 24, gray, (local - .39) / .54, { weight: 470, tracking: -.3 });
  const metrics = [['431K+', 'DOWNLOADS'], ['300K+', 'USERS ACQUIRED'], ['IDR 3T+', 'TRANSACTION VALUE']];
  metrics.forEach(([n, label], i) => {
    const p = out((local - .88 - i * .18) / .5);
    ctx.save(); ctx.globalAlpha *= p;
    const x = 600 + i * 320;
    drawText(n, x, 893, 31, i === 1 ? violet : ink, 640, 'center', -1.2);
    drawText(label, x, 928, 11, gray, 620, 'center', 1.05);
    ctx.restore();
  });
  const note = out((local - 1.35) / .4);
  ctx.save(); ctx.globalAlpha *= note;
  drawText('Impact figures as reported in the portfolio case study.', 960, 977, 13, '#898a90', 440, 'center', .05);
  ctx.restore();
}

function renderAt(seconds) {
  const t = Math.max(0, Math.min(DURATION, seconds));
  const segment = DURATION / 5;
  const index = Math.min(4, Math.floor(t / segment));
  const local = t - index * segment;
  const scenes = [sceneOne, sceneTwo, sceneThree, sceneFour, sceneFive];
  background();
  drawSculpture(t, index);
  // Every transition overlaps with smooth timing, keeping the movement continuous.
  const overlap = .48;
  const previousProgress = index > 0 ? smoother(local / overlap) : 1;
  const nextProgress = index < 4 ? 1 - smoother((local - (segment - overlap)) / overlap) : 1;
  ctx.save(); ctx.globalAlpha *= previousProgress * nextProgress;
  scenes[index](index === 0 ? local : local + .22);
  ctx.restore();
  if (index < 4 && local > segment - overlap) {
    const p = smoother((local - (segment - overlap)) / overlap);
    ctx.save(); ctx.globalAlpha *= p;
    scenes[index + 1](local - (segment - overlap));
    ctx.restore();
  }
}

window.renderAt = renderAt;
window.filmMeta = { width: W, height: H, duration: DURATION, fps: FPS };
renderAt(0);

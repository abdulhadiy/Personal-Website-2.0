const W = 1600;
const H = 900;
const DURATION = 10_000;
const FPS = 30;
const canvas = document.querySelector('#stage');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const formatLabel = document.querySelector('#format');
const exportButton = document.querySelector('#export');

const media = {
  laptop: 'media/tuntun-laptop.webp',
  phone: 'media/tuntun-phone.webp',
  ai: 'media/tuntun-ai.jpg',
  research: 'media/tuntun-research.png',
  logo: 'media/tuntun-logo.png',
};
const images = Object.fromEntries(Object.entries(media).map(([key, src]) => {
  const image = new Image();
  image.src = src;
  return [key, image];
}));

const scenes = [
  {
    eyebrow: 'BERPANDU PADA RISET',
    title: ['Investasi', 'dengan panduan.'],
    copy: ['Riset, insight, dan alat untuk', 'investor maupun trader.'],
    pills: ['Mobile + Desktop', '27+ tahun pengalaman sekuritas'],
  },
  {
    eyebrow: 'RISET TUNTUN',
    title: ['Riset yang bantu', 'kamu melangkah.'],
    copy: ['Wawasan pasar diolah menjadi', 'panduan yang lebih jelas.'],
    pills: ['CNBC Indonesia Awards 2025', 'Media Asuransi 2024'],
  },
  {
    eyebrow: 'TUNTUN AI',
    title: ['Insight pasar', 'lebih kontekstual.'],
    copy: ['Tuntun AI membantu merangkum', 'informasi pasar secara real-time.'],
    pills: ['Riset saham', 'Pantau portofolio'],
  },
  {
    eyebrow: 'SESUAI GAYA INVESTASIMU',
    title: ['Investasi atau trading?', 'Pilih caramu.'],
    copy: ['Nikmati biaya transaksi tetap', 'yang ditampilkan dengan jelas.'],
    pills: ['Beli 0,15%', 'Jual 0,25%'],
  },
];

function roundedRect(x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawText(text, x, y, font, color, maxWidth) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, maxWidth);
}

function drawPill(label, x, y, width, height = 42, accent = false, opacity = 1) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  roundedRect(x, y, width, height, height / 2,
    accent ? 'rgba(98,40,247,.22)' : 'rgba(255,255,255,.075)',
    accent ? 'rgba(167,139,250,.5)' : 'rgba(255,255,255,.14)');
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accent ? '#E5DCFF' : '#D4D3DA';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 18, y + height / 2);
  ctx.restore();
}

function drawBase(t) {
  ctx.fillStyle = '#05050A';
  ctx.fillRect(0, 0, W, H);

  const pulse = .82 + .12 * Math.sin(Math.PI * 2 * t / DURATION);
  const glow = ctx.createRadialGradient(1080, 235, 14, 1080, 360, 760);
  glow.addColorStop(0, `rgba(91,56,255,${.31 * pulse})`);
  glow.addColorStop(.48, `rgba(44,37,134,${.18 * pulse})`);
  glow.addColorStop(1, 'rgba(5,5,10,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Slow, periodic beam and motes carry the luminous Tuntun look without a hard loop cut.
  const beam = ctx.createLinearGradient(860, 0, 1350, 820);
  beam.addColorStop(0, `rgba(116,82,255,${.17 * pulse})`);
  beam.addColorStop(.48, 'rgba(97,70,220,.06)');
  beam.addColorStop(1, 'rgba(97,70,220,0)');
  ctx.save();
  ctx.globalAlpha = .8;
  ctx.beginPath();
  ctx.moveTo(900, 0); ctx.lineTo(1240, 0); ctx.lineTo(1550, 810); ctx.lineTo(500, 810);
  ctx.closePath(); ctx.fillStyle = beam; ctx.fill();
  ctx.restore();

  for (let i = 0; i < 34; i++) {
    const phase = (i * .61803398875 + t / DURATION) % 1;
    const x = 700 + ((i * 137) % 800) + Math.sin(phase * Math.PI * 2) * 18;
    const y = 80 + ((i * 89) % 650) + Math.cos(phase * Math.PI * 2) * 14;
    const alpha = .1 + .22 * (.5 + .5 * Math.sin(phase * Math.PI * 2));
    ctx.fillStyle = `rgba(211,201,255,${alpha})`;
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 2.2 : 1.3, 0, Math.PI * 2); ctx.fill();
  }

  // Discreet rounded frame echoes the framed product compositions in the reference clip.
  roundedRect(30, 30, W - 60, H - 60, 38, 'rgba(10,11,20,.55)', 'rgba(255,255,255,.09)', 1.2);
  roundedRect(48, 48, W - 96, H - 96, 31, null, 'rgba(255,255,255,.035)', 1);

  if (images.logo.complete && images.logo.naturalWidth) {
    ctx.drawImage(images.logo, 96, 79, 220, 68);
  } else {
    drawText('Tuntun', 100, 126, '700 34px system-ui, sans-serif', '#fff');
  }
  drawText('INVEST WITH GUIDANCE', 1290, 119, '600 15px system-ui, sans-serif', '#B7A5FF');
  ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(100, 167, 1400, 1);

  const float = Math.sin(Math.PI * 2 * t / DURATION);
  if (images.laptop.complete && images.laptop.naturalWidth) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.48)'; ctx.shadowBlur = 42; ctx.shadowOffsetY = 24;
    ctx.drawImage(images.laptop, 805 + float * 8, 300 + float * 10, 670, 568);
    ctx.restore();
  }
  if (images.phone.complete && images.phone.naturalWidth) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.58)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 22;
    ctx.drawImage(images.phone, 1240 - float * 6, 186 - float * 7, 244, 392);
    ctx.restore();
  }

  // A small translucent market badge floats above the hardware.
  ctx.save();
  ctx.translate(1038, 247 + float * 8);
  ctx.shadowColor = 'rgba(0,0,0,.32)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
  roundedRect(0, 0, 238, 76, 18, 'rgba(17,17,29,.88)', 'rgba(255,255,255,.16)');
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(28, 38, 6, 0, Math.PI * 2); ctx.fill();
  drawText('PASAR INDONESIA', 46, 31, '700 12px system-ui, sans-serif', '#9694A4');
  drawText('Riset  ·  Insight  ·  Aksi', 46, 53, '600 15px system-ui, sans-serif', '#F5F4F6');
  ctx.restore();

  drawText('Investasi mengandung risiko. Kenali tujuan dan profil risikomu.', 100, 824,
    '500 13px system-ui, sans-serif', 'rgba(221,220,231,.57)');
  drawText('01 / 04', 1422, 824, '600 13px system-ui, sans-serif', 'rgba(221,220,231,.57)');
}

function drawLeft(scene, opacity, transitionLift = 0) {
  if (!opacity) return;
  const x = 130;
  const y = 286 + transitionLift;
  ctx.save(); ctx.globalAlpha = opacity;
  roundedRect(x, y, 6, 24, 3, '#A78BFA');
  drawText(scene.eyebrow, x + 19, y + 19, '700 15px system-ui, sans-serif', '#B7A5FF');

  ctx.font = '700 65px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#F6F5FA';
  ctx.textBaseline = 'alphabetic';
  scene.title.forEach((line, i) => ctx.fillText(line, x, y + 106 + i * 78, 625));

  ctx.font = '400 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#C2C0CC';
  scene.copy.forEach((line, i) => ctx.fillText(line, x + 1, y + 226 + i * 36, 630));

  let pillX = x;
  for (let i = 0; i < scene.pills.length; i++) {
    const label = scene.pills[i];
    ctx.font = '600 15px system-ui, sans-serif';
    const width = Math.min(340, ctx.measureText(label).width + 36);
    if (pillX + width > 745) pillX = x;
    const pillY = y + 294 + (pillX === x && i > 0 ? 52 : 0);
    drawPill(label, pillX, pillY, width, 42, i === 0, 1);
    pillX += width + 12;
  }
  ctx.restore();
}

function drawResearchPanel(t, opacity) {
  if (!opacity || !images.research.complete) return;
  const lift = Math.sin(Math.PI * 2 * t / DURATION + .7) * 8;
  ctx.save(); ctx.globalAlpha = opacity;
  ctx.translate(1130, 172 + lift); ctx.rotate(-.018);
  ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 23;
  roundedRect(0, 0, 354, 452, 20, '#F9FAFC', 'rgba(255,255,255,.48)');
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.roundRect(13, 13, 328, 426, 13); ctx.clip();
  ctx.drawImage(images.research, 13, 13, 328, 426);
  ctx.restore();

  // A floating award card is supporting evidence, not a return or performance promise.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = opacity;
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
  roundedRect(894, 629 + lift, 376, 94, 18, 'rgba(20,19,31,.95)', 'rgba(255,255,255,.14)');
  ctx.shadowColor = 'transparent';
  drawText('AWARD-WINNING RESEARCH', 916, 662 + lift, '700 12px system-ui, sans-serif', '#B7A5FF');
  drawText('CNBC Indonesia Awards 2025', 916, 689 + lift, '600 16px system-ui, sans-serif', '#F4F2F8');
  ctx.restore();
}

function drawAIPanel(t, opacity) {
  if (!opacity || !images.ai.complete) return;
  const float = Math.sin(Math.PI * 2 * t / DURATION + 1.1) * 9;
  ctx.save(); ctx.globalAlpha = opacity;
  ctx.shadowColor = 'rgba(0,0,0,.48)'; ctx.shadowBlur = 42; ctx.shadowOffsetY = 22;
  roundedRect(972, 184 + float, 500, 284, 24, '#161333', 'rgba(255,255,255,.18)');
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.roundRect(982, 194 + float, 480, 264, 18); ctx.clip();
  ctx.drawImage(images.ai, 982, 194 + float, 480, 264);
  ctx.restore();
  drawPill('AI Broker Summary', 958, 506 + float, 205, 44, true, opacity);
  drawPill('Key Events', 1175, 506 + float, 138, 44, false, opacity);
  drawPill('AI Screener', 1324, 506 + float, 148, 44, false, opacity);
  ctx.restore();
}

function drawFeePanel(t, opacity) {
  if (!opacity) return;
  const lift = Math.sin(Math.PI * 2 * t / DURATION + 2.1) * 8;
  ctx.save(); ctx.globalAlpha = opacity;
  ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 20;
  roundedRect(925, 592 + lift, 480, 148, 22, 'rgba(17,17,28,.96)', 'rgba(255,255,255,.16)');
  ctx.shadowColor = 'transparent';
  drawText('BIAYA TRANSAKSI TETAP', 954, 628 + lift, '700 13px system-ui, sans-serif', '#A9A6B7');
  roundedRect(950, 650 + lift, 196, 60, 14, 'rgba(98,40,247,.23)', 'rgba(167,139,250,.33)');
  roundedRect(1162, 650 + lift, 218, 60, 14, 'rgba(255,255,255,.065)', 'rgba(255,255,255,.12)');
  drawText('BELI', 968, 672 + lift, '700 11px system-ui, sans-serif', '#B7A5FF');
  drawText('0,15%', 968, 697 + lift, '700 22px system-ui, sans-serif', '#F6F5FA');
  drawText('JUAL', 1180, 672 + lift, '700 11px system-ui, sans-serif', '#A9A6B7');
  drawText('0,25%', 1180, 697 + lift, '700 22px system-ui, sans-serif', '#F6F5FA');
  ctx.restore();
}

function ease(value) { return value * value * (3 - 2 * value); }

function renderAt(milliseconds) {
  const t = ((milliseconds % DURATION) + DURATION) % DURATION;
  drawBase(t);
  const segmentMs = DURATION / scenes.length;
  const index = Math.floor(t / segmentMs);
  const local = t - index * segmentMs;
  const transitionStart = segmentMs - 430;
  const transition = local > transitionStart ? ease((local - transitionStart) / 430) : 0;
  const next = (index + 1) % scenes.length;
  drawLeft(scenes[index], 1 - transition, -transition * 12);
  if (transition > 0) drawLeft(scenes[next], transition, (1 - transition) * 12);

  const layers = [
    { index: 1, draw: drawResearchPanel },
    { index: 2, draw: drawAIPanel },
    { index: 3, draw: drawFeePanel },
  ];
  for (const layer of layers) {
    let alpha = 0;
    if (index === layer.index) alpha = 1 - transition;
    if (next === layer.index) alpha = transition;
    if (alpha > 0) layer.draw(t, alpha);
  }

  // Progress indicator advances around the ten-second cycle and closes back on itself.
  roundedRect(1320, 787, 178, 4, 2, 'rgba(255,255,255,.14)');
  roundedRect(1320, 787, 178 * t / DURATION, 4, 2, '#8D6BFF');
}

let animationFrame = 0;
let liveStart = performance.now();
function liveLoop(now) {
  renderAt(now - liveStart);
  animationFrame = requestAnimationFrame(liveLoop);
}

function chooseMimeType() {
  const candidates = [
    ['video/mp4;codecs=avc1.42E01E', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm;codecs=vp8', 'webm'],
    ['video/webm', 'webm'],
  ];
  return candidates.find(([type]) => MediaRecorder.isTypeSupported(type)) || null;
}

async function exportVideo() {
  const supported = chooseMimeType();
  if (!supported || !canvas.captureStream || !window.MediaRecorder) {
    status.textContent = 'Browser ini tidak mendukung ekspor video langsung.';
    return;
  }
  exportButton.disabled = true;
  exportButton.textContent = 'Merekam satu siklus…';
  status.textContent = 'Merekam 300 frame pada 30 fps. Jangan tutup tab ini.';
  cancelAnimationFrame(animationFrame);

  const [mimeType, extension] = supported;
  const stream = canvas.captureStream(FPS);
  const chunks = [];
  let recorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  } catch (error) {
    stream.getTracks().forEach(track => track.stop());
    exportButton.disabled = false;
    exportButton.textContent = 'Ekspor video 10 detik';
    status.textContent = `Tidak bisa memulai rekaman: ${error.message}`;
    liveStart = performance.now(); animationFrame = requestAnimationFrame(liveLoop);
    return;
  }
  recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
  recorder.addEventListener('stop', () => {
    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tuntun-investasi-dengan-panduan-10s-loop.${extension}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    stream.getTracks().forEach(track => track.stop());
    formatLabel.textContent = `${extension.toUpperCase()} · 1600 × 900 · 30 fps`;
    status.textContent = `Selesai · ${(blob.size / 1_000_000).toFixed(1)} MB · durasi 10 detik · loop`;
    exportButton.disabled = false;
    exportButton.textContent = 'Ekspor lagi';
    liveStart = performance.now(); animationFrame = requestAnimationFrame(liveLoop);
  }, { once: true });

  renderAt(0);
  recorder.start(250);
  const start = performance.now();
  function recordFrame() {
    const elapsed = performance.now() - start;
    renderAt(Math.min(elapsed, DURATION));
    if (elapsed < DURATION) requestAnimationFrame(recordFrame);
  }
  requestAnimationFrame(recordFrame);
  setTimeout(() => {
    renderAt(DURATION);
    recorder.stop();
  }, DURATION);
}

const preferred = chooseMimeType();
formatLabel.textContent = preferred ? `${preferred[1].toUpperCase()} · 1600 × 900 · 30 fps` : 'Ekspor video tidak tersedia';
exportButton.disabled = !preferred;
exportButton.addEventListener('click', exportVideo);

Promise.all(Object.values(images).map(image => image.decode().catch(() => undefined))).then(() => {
  renderAt(0);
  liveStart = performance.now();
  animationFrame = requestAnimationFrame(liveLoop);
  exportButton.disabled = !chooseMimeType();
});

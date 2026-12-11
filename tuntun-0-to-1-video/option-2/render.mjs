import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(dir);
const out = path.join(dir, 'tuntun-0-to-1-option-2.mp4');
const fps = 60;
const duration = 14.4;
const frames = fps * duration;
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tuntun-film-chrome-'));
const debugPort = 9468;

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
};
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});

let browser;
let ffmpeg;
let socket;
let id = 0;
const pending = new Map();

function command(method, params = {}) {
  const current = ++id;
  return new Promise((resolve, reject) => {
    pending.set(current, { resolve, reject });
    socket.send(JSON.stringify({ id: current, method, params }));
  });
}

async function waitFor(predicate, timeout = 15000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    if (await predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for the local Chrome page.');
}

async function writeFrame(data) {
  if (ffmpeg.stdin.write(data)) return;
  await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
}

try {
  if (!fs.existsSync(chrome)) throw new Error(`Chrome not found at ${chrome}`);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/option-2/index.html`;
  browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--remote-allow-origins=*', `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let chromeError = '';
  browser.stderr.on('data', chunk => { chromeError += chunk.toString(); });
  await waitFor(async () => {
    try { return (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).ok; }
    catch { return false; }
  }, 30000);

  const targetResponse = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  const target = await targetResponse.json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(String(event.data));
    if (message.id && pending.has(message.id)) {
      const task = pending.get(message.id); pending.delete(message.id);
      message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result);
    }
  });

  await command('Page.enable');
  await command('Runtime.enable');
  await command('Page.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await command('Page.navigate', { url });
  await waitFor(async () => {
    const result = await command('Runtime.evaluate', { expression: 'Boolean(window.renderAt && window.filmMeta)' });
    return result.result.value === true;
  });
  await waitFor(async () => {
    const result = await command('Runtime.evaluate', { expression: 'Object.values(document.images).every(i => i.complete && i.naturalWidth > 0)' });
    return result.result.value === true;
  }, 30000);

  ffmpeg = spawn('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'medium',
    '-crf', '18', '-vf', 'format=yuv420p', '-color_range', 'tv', '-r', String(fps), '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffmpegError = '';
  ffmpeg.stderr.on('data', chunk => { ffmpegError += chunk.toString(); });
  ffmpeg.stdin.on('error', error => { ffmpegError += error.message; });

  for (let i = 0; i < frames; i++) {
    const time = i / fps;
    await command('Runtime.evaluate', { expression: `window.renderAt(${time.toFixed(6)})` });
    const shot = await command('Page.captureScreenshot', { format: 'jpeg', quality: 94, fromSurface: true, captureBeyondViewport: false });
    if (i === 0) {
      await command('Runtime.evaluate', { expression: 'window.renderAt(0.5)' });
      const coverShot = await command('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      fs.writeFileSync(path.join(dir, 'poster-option-2.png'), Buffer.from(coverShot.data, 'base64'));
    }
    await writeFrame(Buffer.from(shot.data, 'base64'));
    if (i % 60 === 0) console.log(`Rendering ${Math.round(i / frames * 100)}% (${i}/${frames})`);
  }
  ffmpeg.stdin.end();
  const exitCode = await new Promise((resolve, reject) => {
    ffmpeg.once('error', reject);
    ffmpeg.once('close', resolve);
  });
  if (exitCode !== 0) throw new Error(`ffmpeg exited with code ${exitCode}: ${ffmpegError}`);
  console.log(`Created ${out}`);
  console.log(`Frames: ${frames} · ${duration}s · ${fps} fps · 1920×1080`);
} catch (error) {
  console.error(error.stack ?? error);
  if (browser && !browser.killed) browser.kill('SIGTERM');
  if (ffmpeg && !ffmpeg.killed) ffmpeg.kill('SIGTERM');
  process.exitCode = 1;
} finally {
  if (socket && socket.readyState === WebSocket.OPEN) socket.close();
  if (browser && browser.exitCode === null) {
    browser.kill('SIGTERM');
    await new Promise(resolve => {
      const timeout = setTimeout(resolve, 2000);
      browser.once('close', () => { clearTimeout(timeout); resolve(); });
    });
  }
  await new Promise(resolve => server.close(resolve));
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); }
  catch { /* Chrome may still be releasing a temporary profile file. */ }
}

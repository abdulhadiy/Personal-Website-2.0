(() => {
  if (window.__dotGridWarp) return;
  window.__dotGridWarp = true;

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gridSelector = '.pattern-frame';
  const grid = { gap: 11.30833, originX: 2.70417, originY: 3.44167, reach: 150, push: 26, radius: 0.7375, color: '#6E6F73' };
  let canvas = null;
  let context = null;
  let frameId = 0;
  let mounted = false;
  let pointer = { x: 0, y: 0, targetX: 0, targetY: 0, hasPosition: false, inViewport: false, interactive: false };
  let fieldStrength = 0;
  let removeListeners = [];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const listen = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    return () => target.removeEventListener(type, handler, options);
  };

  function resizeCanvas() {
    if (!canvas || !context) return;
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function distanceToRect(x, y, rect) {
    const nearestX = clamp(x, rect.left, rect.right);
    const nearestY = clamp(y, rect.top, rect.bottom);
    return Math.hypot(x - nearestX, y - nearestY);
  }

  function interactiveAtPointer() {
    const element = document.elementFromPoint(pointer.targetX, pointer.targetY);
    pointer.interactive = Boolean(element?.closest('a, button, input'));
  }

  function updatePatternMask(frame, strength) {
    const pattern = frame.querySelector('.pattern');
    if (!pattern || strength <= 0.005 || !pointer.inViewport) {
      if (pattern) {
        pattern.style.maskImage = '';
        pattern.style.webkitMaskImage = '';
      }
      return;
    }

    const rect = pattern.getBoundingClientRect();
    const localX = pointer.x - rect.left;
    const localY = pointer.y - rect.top;
    const frameScale = clamp(frame.getBoundingClientRect().width / 800, 0.55, 1);
    const reach = grid.reach * frameScale;
    const centerAlpha = 1 - strength;
    const mask = `radial-gradient(circle ${reach}px at ${localX}px ${localY}px, rgba(0,0,0,${centerAlpha}) 0, rgba(0,0,0,${centerAlpha}) ${reach * 0.48}px, #000 ${reach}px)`;
    pattern.style.maskImage = mask;
    pattern.style.webkitMaskImage = mask;
  }

  function drawImageMask(image) {
    const isVideo = image instanceof HTMLVideoElement;
    const sourceWidth = isVideo ? image.videoWidth : image.naturalWidth;
    const sourceHeight = isVideo ? image.videoHeight : image.naturalHeight;
    const isReady = isVideo ? image.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA : image.complete;
    if (!isReady || !sourceWidth || !sourceHeight) return;
    const rect = image.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const style = getComputedStyle(image);
    const opacity = clamp(Number.parseFloat(style.opacity) || 0, 0, 1);
    if (opacity <= 0.005) return;

    context.globalCompositeOperation = 'destination-out';
    context.globalAlpha = opacity;

    const fit = style.objectFit;
    const sourceRatio = sourceWidth / sourceHeight;
    const targetRatio = rect.width / rect.height;
    if (fit === 'cover') {
      let sx = 0;
      let sy = 0;
      let sw = image.naturalWidth;
      let sh = image.naturalHeight;
      if (sourceRatio > targetRatio) {
        sw = sourceHeight * targetRatio;
        sx = (sourceWidth - sw) / 2;
      } else {
        sh = sourceWidth / targetRatio;
        sy = (sourceHeight - sh) / 2;
      }
      context.drawImage(image, sx, sy, sw, sh, rect.left, rect.top, rect.width, rect.height);
    } else if (fit === 'contain') {
      const scale = Math.min(rect.width / sourceWidth, rect.height / sourceHeight);
      const width = sourceWidth * scale;
      const height = sourceHeight * scale;
      context.drawImage(image, rect.left + (rect.width - width) / 2, rect.top + (rect.height - height) / 2, width, height);
    } else {
      context.drawImage(image, rect.left, rect.top, rect.width, rect.height);
    }
  }

  function drawTarget(frame, x, y, strength) {
    const frameRect = frame.getBoundingClientRect();
    const pattern = frame.querySelector('.pattern');
    if (!pattern || frameRect.width <= 0 || frameRect.height <= 0) return;
    if (frameRect.right < 0 || frameRect.bottom < 0 || frameRect.left > innerWidth || frameRect.top > innerHeight) return;

    const scale = clamp(frameRect.width / 800, 0.55, 1);
    const reach = grid.reach * scale;
    if (distanceToRect(x, y, frameRect) > reach) {
      updatePatternMask(frame, 0);
      return;
    }

    const patternRect = pattern.getBoundingClientRect();
    const gap = grid.gap;
    const firstX = patternRect.left + grid.originX;
    const firstY = patternRect.top + grid.originY;
    const minX = Math.max(frameRect.left, x - reach);
    const maxX = Math.min(frameRect.right, x + reach);
    const minY = Math.max(frameRect.top, y - reach);
    const maxY = Math.min(frameRect.bottom, y + reach);
    const firstColumn = Math.max(0, Math.ceil((minX - firstX) / gap));
    const lastColumn = Math.floor((maxX - firstX) / gap);
    const firstRow = Math.max(0, Math.ceil((minY - firstY) / gap));
    const lastRow = Math.floor((maxY - firstY) / gap);
    const push = Math.min(grid.push * scale, gap * 0.88);
    const swellBoost = pointer.interactive ? 1.06 : 1;

    context.save();
    context.beginPath();
    context.rect(frameRect.left + 2, frameRect.top + 2, Math.max(0, frameRect.width - 4), Math.max(0, frameRect.height - 4));
    context.clip();
    context.fillStyle = grid.color;
    context.globalCompositeOperation = 'source-over';

    for (let row = firstRow; row <= lastRow; row += 1) {
      const baseY = firstY + row * gap;
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        const baseX = firstX + column * gap;
        const dx = baseX - x;
        const dy = baseY - y;
        const distance = Math.hypot(dx, dy);
        if (distance >= reach) continue;

        const falloff = 1 - distance / reach;
        const eased = falloff * falloff * (3 - 2 * falloff);
        const displacement = push * eased;
        const directionX = distance > 0.001 ? dx / distance : 0;
        const directionY = distance > 0.001 ? dy / distance : -1;
        const radius = grid.radius * (1 + 0.8 * eased * swellBoost);
        context.globalAlpha = strength * eased * 0.8;
        context.beginPath();
        context.arc(baseX + directionX * displacement, baseY + directionY * displacement, radius, 0, Math.PI * 2);
        context.fill();
      }
    }

    // Keep the interactive artwork visually in front of the moving background dots.
    frame.querySelectorAll('.case-display .case-asset').forEach(drawImageMask);
    context.restore();
    updatePatternMask(frame, strength);
  }

  function scheduleFrame() {
    if (mounted && !frameId) frameId = window.requestAnimationFrame(render);
  }

  function render() {
    frameId = 0;
    if (!mounted || !context || !canvas) return;

    const frames = document.querySelectorAll(gridSelector);
    const inRange = pointer.inViewport && Array.from(frames).some((frame) => {
      const rect = frame.getBoundingClientRect();
      return distanceToRect(pointer.x, pointer.y, rect) <= grid.reach * clamp(rect.width / 800, 0.55, 1);
    });
    const wantedStrength = inRange ? 1 : 0;
    if (!pointer.hasPosition || !pointer.inViewport) {
      context.clearRect(0, 0, innerWidth, innerHeight);
      fieldStrength = 0;
      frames.forEach((frame) => updatePatternMask(frame, 0));
      return;
    }

    pointer.x += (pointer.targetX - pointer.x) * 0.34;
    pointer.y += (pointer.targetY - pointer.y) * 0.34;
    fieldStrength += (wantedStrength - fieldStrength) * 0.22;
    if (Math.abs(wantedStrength - fieldStrength) < 0.005) fieldStrength = wantedStrength;

    context.clearRect(0, 0, innerWidth, innerHeight);
    frames.forEach((frame) => drawTarget(frame, pointer.x, pointer.y, fieldStrength));

    const pointerSettled = Math.hypot(pointer.targetX - pointer.x, pointer.targetY - pointer.y) < 0.1;
    const strengthSettled = Math.abs(wantedStrength - fieldStrength) < 0.005;
    if (!pointerSettled || !strengthSettled) scheduleFrame();
  }

  function movePointer(event) {
    if (event.pointerType === 'touch') return;
    pointer.targetX = event.clientX;
    pointer.targetY = event.clientY;
    pointer.inViewport = true;
    if (!pointer.hasPosition) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.hasPosition = true;
    }
    interactiveAtPointer();
    scheduleFrame();
  }

  function leaveViewport(event) {
    if (event.relatedTarget) return;
    pointer.inViewport = false;
    pointer.interactive = false;
    scheduleFrame();
  }

  function refreshAfterLayout() {
    if (pointer.inViewport && pointer.hasPosition) interactiveAtPointer();
    resizeCanvas();
    scheduleFrame();
  }

  function mount() {
    if (mounted || !document.querySelector(gridSelector)) return;
    mounted = true;
    canvas = document.createElement('canvas');
    canvas.className = 'dot-grid-warp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;z-index:90;width:100vw;height:100vh;pointer-events:none;';
    document.body.appendChild(canvas);
    context = canvas.getContext('2d', { alpha: true });
    resizeCanvas();

    removeListeners = [
      listen(window, 'pointermove', movePointer, { passive: true }),
      listen(window, 'pointerout', leaveViewport, { passive: true }),
      listen(window, 'blur', () => { pointer.inViewport = false; pointer.interactive = false; scheduleFrame(); }),
      listen(window, 'resize', refreshAfterLayout, { passive: true }),
      listen(window, 'scroll', refreshAfterLayout, { passive: true, capture: true }),
      listen(document, 'visibilitychange', () => {
        if (document.hidden) {
          pointer.inViewport = false;
          pointer.interactive = false;
        }
        scheduleFrame();
      })
    ];
  }

  function unmount() {
    if (!mounted) return;
    mounted = false;
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    removeListeners.forEach((remove) => remove());
    removeListeners = [];
    document.querySelectorAll(`${gridSelector} .pattern`).forEach((pattern) => {
      pattern.style.maskImage = '';
      pattern.style.webkitMaskImage = '';
    });
    canvas?.remove();
    canvas = null;
    context = null;
    fieldStrength = 0;
    pointer = { x: 0, y: 0, targetX: 0, targetY: 0, hasPosition: false, inViewport: false, interactive: false };
  }

  function syncMode() {
    if (finePointer.matches && !reducedMotion.matches) mount();
    else unmount();
  }

  const onMediaChange = () => syncMode();
  if (finePointer.addEventListener) finePointer.addEventListener('change', onMediaChange);
  else finePointer.addListener(onMediaChange);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMediaChange);
  else reducedMotion.addListener(onMediaChange);
  window.addEventListener('pagehide', unmount);
  window.addEventListener('pageshow', syncMode);
  syncMode();
})();

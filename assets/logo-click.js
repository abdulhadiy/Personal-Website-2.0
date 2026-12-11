(() => {
  const logo = document.querySelector('.brand-mark');
  if (!logo) return;
  const scriptUrl = document.currentScript?.src;
  const clickSound = scriptUrl ? new Audio(new URL('sounds/jump-8bit.mp3?v=20261118-3', scriptUrl)) : null;
  const revealSound = scriptUrl ? new Audio(new URL('sounds/jingles-steel-09.mp3?v=20261118-2', scriptUrl)) : null;
  if (clickSound) {
    clickSound.preload = 'auto';
    clickSound.volume = 0.35;
  }
  if (revealSound) {
    revealSound.preload = 'auto';
    revealSound.volume = 0.35;
  }
  let dismissTimer = 0;
  let tiltTimer = 0;
  let clickCount = 0;
  let tiltPositive = false;
  let pointerOverLogo = false;

  const setOpen = (open) => {
    window.clearTimeout(dismissTimer);
    dismissTimer = 0;
    logo.classList.toggle('is-clicked', open);
    logo.setAttribute('aria-expanded', String(open));
    if (open) dismissTimer = window.setTimeout(() => {
      clickCount = 0;
      tiltPositive = false;
      setOpen(false);
    }, 3000);
  };

  const resetTilt = () => {
    window.clearTimeout(tiltTimer);
    tiltTimer = 0;
    const artwork = logo.querySelector('.brand-logo');
    if (artwork) artwork.style.transform = '';
  };
  const playSound = (audio) => {
    if (!audio || window.siteSettings?.soundEnabled === false) return;
    audio.pause();
    audio.currentTime = 0;
    const playback = audio.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  };
  window.addEventListener('site-settings-change', (event) => {
    if (event.detail?.soundEnabled === false) {
      [clickSound, revealSound].forEach((audio) => {
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
      });
    }
  });

  logo.addEventListener('click', () => {
    if (logo.classList.contains('is-clicked')) return;
    clickCount += 1;
    if (clickCount < 5) {
      tiltPositive = !tiltPositive;
      const artwork = logo.querySelector('.brand-logo');
      if (artwork) artwork.style.transform = `rotate(${tiltPositive ? 24 : -24}deg)`;
      window.clearTimeout(tiltTimer);
      if (!pointerOverLogo) tiltTimer = window.setTimeout(resetTilt, 900);
      playSound(clickSound);
    } else {
      resetTilt();
      setOpen(true);
      playSound(revealSound);
    }
  });

  logo.addEventListener('pointerenter', () => { pointerOverLogo = true; });
  logo.addEventListener('pointerleave', () => {
    pointerOverLogo = false;
    resetTilt();
  });

  document.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Node && !logo.contains(event.target)) {
      clickCount = 0;
      tiltPositive = false;
      setOpen(false);
      if (!pointerOverLogo) resetTilt();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clickCount = 0;
      tiltPositive = false;
      setOpen(false);
      if (!pointerOverLogo) resetTilt();
    }
  });
})();

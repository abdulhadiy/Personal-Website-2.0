(() => {
  const scriptUrl = document.currentScript?.src;
  if (!scriptUrl) return;

  const soundUrl = (file) => {
    const url = new URL(`sounds/${file}`, scriptUrl);
    if (!url.search) url.searchParams.set('v', '20261028-8');
    return url.href;
  };
  const hoverSound = new Audio(soundUrl('hover.mp3'));
  const clickSound = new Audio(soundUrl('click.mp3'));
  const scrollSound = new Audio(soundUrl('scroll.mp3'));
  const siteSounds = [hoverSound, clickSound, scrollSound];
  const mobileView = window.matchMedia('(max-width: 780px)');
  const interactiveSelector = 'a[href], button:not(:disabled):not([aria-disabled="true"]), [role="button"]:not([aria-disabled="true"]), input[type="button"], input[type="submit"], input[type="reset"]';
  // Case pages are for reading, so scrolling them stays silent.
  const isCasePage = Boolean(document.querySelector('.native-case'));
  const navigationSoundDelay = 120;
  const scrollStartCooldown = 250;
  const scrollStopDelay = 160;
  const scrollFadeDuration = 180;
  const scrollSoundVolume = 0.25;
  let lastScrollStartAt = -Infinity;
  let scrollStopTimer;
  let scrollFadeFrame = 0;
  let scrollFadeTarget = scrollSoundVolume;
  let removeScrollListeners = [];

  hoverSound.preload = 'auto';
  clickSound.preload = 'auto';
  scrollSound.preload = isCasePage ? 'none' : 'auto';
  hoverSound.volume = 0.25;
  clickSound.volume = 0.25;
  scrollSound.volume = scrollSoundVolume;

  const findInteractive = (target) => target instanceof Element ? target.closest(interactiveSelector) : null;

  const play = (audio) => {
    if (window.siteSettings?.soundEnabled === false) return;
    if (!audio.paused) {
      audio.pause();
      audio.currentTime = 0;
    }

    const playback = audio.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  };

  const fadeScrollSound = (targetVolume, duration, onComplete) => {
    if (scrollFadeFrame && targetVolume === scrollFadeTarget) return;
    if (scrollFadeFrame) cancelAnimationFrame(scrollFadeFrame);
    scrollFadeFrame = 0;
    scrollFadeTarget = targetVolume;
    const initialVolume = scrollSound.volume;
    if (initialVolume === targetVolume) {
      onComplete?.();
      return;
    }
    const startedAt = performance.now();

    const updateVolume = (now) => {
      const progress = Math.max(0, Math.min((now - startedAt) / duration, 1));
      scrollSound.volume = initialVolume + (targetVolume - initialVolume) * progress;

      if (progress < 1) {
        scrollFadeFrame = requestAnimationFrame(updateVolume);
        return;
      }

      scrollFadeFrame = 0;
      onComplete?.();
    };

    scrollFadeFrame = requestAnimationFrame(updateVolume);
  };

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const interactive = findInteractive(event.target);
    if (!interactive) return;
    if (event.relatedTarget instanceof Node && interactive.contains(event.relatedTarget)) return;
    play(hoverSound);
  }, true);

  const handleScrollActivity = () => {
    if (!window.siteSettings?.soundEnabled || mobileView.matches) return;
    const now = performance.now();
    window.clearTimeout(scrollStopTimer);

    if (scrollSound.paused && now - lastScrollStartAt >= scrollStartCooldown) {
      lastScrollStartAt = now;
      scrollSound.volume = 0;
      play(scrollSound);
    }

    if (!scrollSound.paused) fadeScrollSound(scrollSoundVolume, 70);

    scrollStopTimer = window.setTimeout(() => {
      fadeScrollSound(0, scrollFadeDuration, () => {
        if (!scrollSound.paused) {
          scrollSound.pause();
          scrollSound.currentTime = 0;
        }
        scrollSound.volume = scrollSoundVolume;
      });
    }, scrollStopDelay);
  };

  const enableScrollSound = () => {
    if (isCasePage) return;
    if (!window.siteSettings?.soundEnabled || mobileView.matches || removeScrollListeners.length) return;
    const options = { capture: true, passive: true };
    document.addEventListener('wheel', handleScrollActivity, options);
    document.addEventListener('touchmove', handleScrollActivity, options);
    document.addEventListener('scroll', handleScrollActivity, options);
    removeScrollListeners = [
      () => document.removeEventListener('wheel', handleScrollActivity, options),
      () => document.removeEventListener('touchmove', handleScrollActivity, options),
      () => document.removeEventListener('scroll', handleScrollActivity, options)
    ];
  };

  const disableScrollSound = () => {
    removeScrollListeners.forEach((remove) => remove());
    removeScrollListeners = [];
    window.clearTimeout(scrollStopTimer);
    if (scrollFadeFrame) cancelAnimationFrame(scrollFadeFrame);
    scrollFadeFrame = 0;
    scrollFadeTarget = scrollSoundVolume;
    if (!scrollSound.paused) {
      scrollSound.pause();
      scrollSound.currentTime = 0;
    }
    scrollSound.volume = scrollSoundVolume;
  };

  const syncScrollSound = () => {
    if (!window.siteSettings?.soundEnabled || mobileView.matches) disableScrollSound();
    else enableScrollSound();
  };

  if (mobileView.addEventListener) mobileView.addEventListener('change', syncScrollSound);
  else mobileView.addListener(syncScrollSound);
  syncScrollSound();
  window.addEventListener('site-settings-change', syncScrollSound);
  window.addEventListener('site-settings-change', (event) => {
    if (event.detail?.soundEnabled === false) {
      siteSounds.forEach((audio) => {
        // Let the click that switches sound off finish like every other CTA click.
        if (audio === clickSound && event.detail?.source === 'sound') return;
        audio.pause();
        audio.currentTime = 0;
      });
    } else if (event.detail?.soundEnabled === true && event.detail?.source === 'sound') {
      play(clickSound);
    }
  });

  document.addEventListener('click', (event) => {
    const interactive = findInteractive(event.target);
    if (!interactive) return;

    if (interactive.matches('.brand-mark')) return;
    play(clickSound);

    if (!(interactive instanceof HTMLAnchorElement) || event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (interactive.hasAttribute('download')) return;
    const target = interactive.getAttribute('target');
    if (target && target.toLowerCase() !== '_self') return;

    let destination;
    try {
      destination = new URL(interactive.href, window.location.href);
    } catch {
      return;
    }

    const isMailLink = destination.protocol === 'mailto:';
    const changesDocument = destination.origin !== window.location.origin || destination.pathname !== window.location.pathname;
    if (!isMailLink && !changesDocument) return;

    event.preventDefault();
    window.setTimeout(() => window.location.assign(destination.href), navigationSoundDelay);
  }, true);
})();

const bibitStocksUnlockAudio = new Audio(new URL('sounds/jingles-steel-09.mp3?v=20261113-1', document.currentScript.src));
bibitStocksUnlockAudio.preload = 'auto';
bibitStocksUnlockAudio.volume = 0.35;
const bibitStocksErrorAudio = new Audio(new URL('sounds/error-006.mp3?v=20261114-1', document.currentScript.src));
bibitStocksErrorAudio.preload = 'auto';
bibitStocksErrorAudio.volume = 0.35;
window.addEventListener('site-settings-change', (event) => {
  if (event.detail?.soundEnabled === false) {
    [bibitStocksUnlockAudio, bibitStocksErrorAudio].forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
    });
  }
});

const playBibitStocksSound = (audio) => {
  if (window.siteSettings?.soundEnabled === false) return;
  audio.pause();
  audio.currentTime = 0;
  const playback = audio.play();
  if (playback && typeof playback.catch === 'function') playback.catch(() => {});
};

document.addEventListener('DOMContentLoaded', () => {
  const ACCESS_CODE = '55555';
  const lock = document.querySelector('#case-lock');
  const reader = document.querySelector('.bibit-case .native-reader');
  const sidebar = document.querySelector('.bibit-case .native-sidebar');
  const impact = document.querySelector('#impact');
  const process = document.querySelector('#process');
  const links = [...document.querySelectorAll('.bibit-case .native-nav a')];
  const digits = [...(lock?.querySelectorAll('.case-lock__digits input') || [])];
  const form = lock?.querySelector('.case-lock__form');
  const feedback = lock?.querySelector('.case-lock__feedback');
  if (!lock || !reader || !impact || !process || !form || digits.length !== 5) return;

  let unlocked = false;
  let gateOpen = false;
  let hasPlayedGateEntrySound = false;
  let hasReachedGate = false;
  let closingUp = false;
  let lastScrollY = window.scrollY;
  let pinnedScrollY = 0;
  let lockTopPx = 255;
  let settlingAtImpact = false;
  let impactSettleTargetY = 0;
  let correctingScroll = false;
  let closeTimer = 0;
  let successTimer = 0;
  let focusTimer = 0;
  let touchStartY = 0;
  const tooltip = document.createElement('div');
  tooltip.className = 'case-lock-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  document.body.appendChild(tooltip);

  const hasCompleteCode = () => digits.every((input) => input.value.length === 1);
  const enteredCode = () => digits.map((input) => input.value).join('');
  const setState = (state) => { lock.dataset.state = state; };
  const syncDigits = () => {
    digits.forEach((input, index) => {
      input.disabled = index > 0 && digits[index - 1].value.length !== 1;
    });
  };
  const setNavLocked = (active) => {
    document.body.classList.toggle('case-is-locked', active);
    links.forEach((link, index) => {
      const restricted = active && index > 1;
      link.classList.toggle('is-locked-label', restricted);
      link.setAttribute('aria-disabled', String(restricted));
      if (active) {
        const current = String(index === 1);
        if (link.getAttribute('aria-current') !== current) link.setAttribute('aria-current', current);
      }
    });
    sidebar?.querySelector('.native-read')?.classList.toggle('is-locked-label', active);
  };
  const getGateTop = () => {
    const smallScreen = window.matchMedia('(max-width:1040px)').matches;
    const sidebarBottom = smallScreen ? (sidebar?.getBoundingClientRect().bottom || 0) : 0;
    const minTop = smallScreen ? sidebarBottom + 8 : 80;
    const impactTop = smallScreen ? sidebarBottom + 12 : 0;
    const contentGap = smallScreen ? 40 : 80;
    const naturalTop = smallScreen ? impactTop + impact.offsetHeight + contentGap : 255;
    return Math.min(Math.max(minTop, naturalTop), Math.max(minTop, window.innerHeight - 220));
  };
  const viewport = window.visualViewport;
  const lockContent = lock.querySelector('.case-lock__content');
  // On-screen keyboards shrink the visual viewport only; fixed elements stay put
  // under the keyboard, so measure the gap between the two.
  let keyboardSettleUntil = 0;
  // moving between digits blurs one field before focusing the next; the
  // keyboard stays up through that gap
  const isKeyboardOpen = () => Boolean(viewport)
    && (digits.includes(document.activeElement) || performance.now() < keyboardSettleUntil)
    && window.innerHeight - viewport.height > 120;
  // one placement per keyboard session: measured while the keyboard slides in,
  // then held still so typing never moves the form
  let keyboardSpot = null;
  const KEYBOARD_SETTLE_MS = 450;
  const positionGate = () => {
    if (!gateOpen) return;
    const readerBox = reader.getBoundingClientRect();
    lock.style.left = `${readerBox.left}px`;
    lock.style.width = `${readerBox.width}px`;
    const keyboardOpen = isKeyboardOpen();
    lock.classList.toggle('is-keyboard', keyboardOpen);
    if (keyboardOpen) {
      if (!keyboardSpot) {
        keyboardSpot = { frozen:false };
        window.setTimeout(() => {
          if (!keyboardSpot) return;
          keyboardSpot.frozen = false;
          positionGate();
          if (keyboardSpot) keyboardSpot.frozen = true;
        }, KEYBOARD_SETTLE_MS);
      }
      if (!keyboardSpot.frozen) {
        // sit the code form right on top of the keyboard
        const visibleBottom = viewport.offsetTop + viewport.height;
        keyboardSpot.top = Math.max(viewport.offsetTop, visibleBottom - lockContent.offsetHeight);
        keyboardSpot.height = visibleBottom - keyboardSpot.top;
        keyboardSpot.scrollY = window.scrollY;
      }
      lock.style.top = `${keyboardSpot.top}px`;
      lock.style.height = `${keyboardSpot.height}px`;
      return;
    }
    keyboardSpot = null;
    lockTopPx = getGateTop();
    lock.style.top = `${lockTopPx}px`;
    lock.style.height = `calc(100dvh - ${lockTopPx}px)`;
  };
  const processStopTarget = () => Math.max(0,
    window.scrollY + process.getBoundingClientRect().top - (gateOpen ? lockTopPx : getGateTop())
  );
  const impactTarget = () => {
    const smallScreen = window.matchMedia('(max-width:1040px)').matches;
    const targetTop = smallScreen ? (sidebar?.getBoundingClientRect().bottom || 0) + 12 : 0;
    return Math.max(0, window.scrollY + impact.getBoundingClientRect().top - targetTop);
  };
  const settleAtImpact = (instant = false) => {
    const targetScrollY = impactTarget();
    pinnedScrollY = targetScrollY;
    if (Math.abs(window.scrollY - targetScrollY) > 2) {
      settlingAtImpact = true;
      impactSettleTargetY = targetScrollY;
      window.scrollTo({ top:targetScrollY, behavior:instant ? 'auto' : 'smooth' });
    }
  };
  const closeGate = () => {
    if (!gateOpen) return;
    gateOpen = false;
    lock.classList.remove('is-open');
    setNavLocked(false);
    window.clearTimeout(successTimer);
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => { lock.hidden = true; }, 500);
  };
  const openGate = (instant = false) => {
    window.clearTimeout(closeTimer);
    hasReachedGate = true;
    if (!gateOpen) {
      if (!hasPlayedGateEntrySound) {
        hasPlayedGateEntrySound = true;
        playBibitStocksSound(bibitStocksErrorAudio);
      }
      gateOpen = true;
      lock.hidden = false;
      setState(hasCompleteCode() ? 'filled' : 'default');
      syncDigits();
      positionGate();
      lock.classList.remove('is-open');
      requestAnimationFrame(() => lock.classList.add('is-open'));
      settleAtImpact(instant);
      window.clearTimeout(focusTimer);
      const focusFirstCodeField = () => {
        if (gateOpen && !unlocked) digits[0].focus({ preventScroll:true });
      };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        requestAnimationFrame(focusFirstCodeField);
      } else {
        focusTimer = window.setTimeout(focusFirstCodeField, 500);
      }
    }
    setNavLocked(true);
  };
  const currentSectionIndex = () => {
    const activeLink = links.find((link) => link.getAttribute('aria-current') === 'true');
    return activeLink ? links.indexOf(activeLink) : 0;
  };
  const updateGate = () => {
    if (unlocked) return;
    const sectionIndex = currentSectionIndex();
    if (sectionIndex === 0) closingUp = false;
    if (sectionIndex >= 2 && !closingUp) openGate();
  };
  const observer = new MutationObserver(updateGate);
  links.forEach((link) => observer.observe(link, { attributes:true, attributeFilter:['aria-current'] }));

  const openBeforeProcessIsSkipped = (distance) => {
    if (unlocked || gateOpen || closingUp || distance <= 0) return false;
    const remaining = process.getBoundingClientRect().top - getGateTop();
    if (remaining > 0 && distance >= remaining) {
      openGate();
      return true;
    }
    return false;
  };
  const reopenAtGateIfCrossed = (distance) => {
    if (unlocked || gateOpen || !hasReachedGate || distance <= 0) return false;
    const remaining = pinnedScrollY - window.scrollY;
    if (remaining <= 0) {
      openGate(true);
      return true;
    }
    if (distance >= remaining) {
      openGate();
      return true;
    }
    return false;
  };
  window.addEventListener('wheel', (event) => {
    if (unlocked) return;
    if (gateOpen && event.deltaY > 0) {
      event.preventDefault();
      return;
    }
    if (gateOpen && event.deltaY < 0) settlingAtImpact = false;
    if (!gateOpen && event.deltaY > 0) closingUp = false;
    const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? window.innerHeight : 1;
    if (reopenAtGateIfCrossed(event.deltaY * unit)) {
      event.preventDefault();
      return;
    }
    if (openBeforeProcessIsSkipped(event.deltaY * unit)) event.preventDefault();
  }, { passive:false, capture:true });
  window.addEventListener('touchstart', (event) => { touchStartY = event.touches[0]?.clientY || 0; }, { passive:true });
  window.addEventListener('touchmove', (event) => {
    const currentY = event.touches[0]?.clientY || touchStartY;
    const downDistance = touchStartY - currentY;
    if (gateOpen && !unlocked && downDistance > 0) event.preventDefault();
    else if (gateOpen && downDistance < 0) settlingAtImpact = false;
    else {
      if (downDistance > 0) closingUp = false;
      if (reopenAtGateIfCrossed(downDistance) || openBeforeProcessIsSkipped(downDistance)) event.preventDefault();
    }
  }, { passive:false });
  document.addEventListener('keydown', (event) => {
    if (unlocked) return;
    if (!gateOpen) {
      const distance = event.key === 'ArrowDown' ? 40
        : ['PageDown','End'].includes(event.key) || (event.key === ' ' && !digits.includes(document.activeElement))
          ? window.innerHeight : 0;
      if (distance > 0) closingUp = false;
      if (reopenAtGateIfCrossed(distance) || openBeforeProcessIsSkipped(distance)) event.preventDefault();
      return;
    }
    if (['ArrowUp','PageUp','Home'].includes(event.key)) settlingAtImpact = false;
    if (['ArrowDown','PageDown','End'].includes(event.key) || (event.key === ' ' && !digits.includes(document.activeElement))) {
      event.preventDefault();
    }
  });
  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    // the browser scrolls on its own to reveal a focused field above the keyboard;
    // that is not the reader leaving the gate
    if (gateOpen && !unlocked && (isKeyboardOpen() || performance.now() < keyboardSettleUntil)) {
      if (keyboardSpot?.frozen && Math.abs(currentScrollY - keyboardSpot.scrollY) > 1) {
        // keep the page behind the form where it was when the keyboard came up
        window.scrollTo({ top:keyboardSpot.scrollY, behavior:'auto' });
      }
      lastScrollY = window.scrollY;
      positionGate();
      return;
    }
    const wasSettling = settlingAtImpact;
    const wasCorrection = correctingScroll;
    correctingScroll = false;
    if (wasSettling && Math.abs(currentScrollY - impactSettleTargetY) <= 2) settlingAtImpact = false;
    if (!wasSettling && !wasCorrection && !unlocked && gateOpen && currentScrollY < lastScrollY - 1) {
      closingUp = true;
      closeGate();
    }
    if (!wasSettling && !wasCorrection && !unlocked && gateOpen && currentScrollY > pinnedScrollY + 1) {
      correctingScroll = true;
      window.scrollTo({ top:pinnedScrollY, behavior:'auto' });
    }
    if (!gateOpen && currentScrollY > lastScrollY + 1) closingUp = false;
    if (!wasSettling && !unlocked && !gateOpen && hasReachedGate && currentScrollY > lastScrollY + 1 && currentScrollY > pinnedScrollY + 1) {
      openGate(true);
    }
    if (!wasSettling && !unlocked && !gateOpen && !closingUp && currentScrollY > lastScrollY + 1 && currentScrollY > processStopTarget() + 1) {
      openGate(true);
    }
    lastScrollY = currentScrollY;
    updateGate();
  }, { passive:true });
  window.addEventListener('resize', positionGate);
  viewport?.addEventListener('resize', positionGate);
  viewport?.addEventListener('scroll', positionGate);
  digits.forEach((input) => {
    input.addEventListener('focus', () => requestAnimationFrame(positionGate));
    // a blur between two digits is followed by a focus; wait before restoring
    input.addEventListener('blur', () => {
      if (viewport && window.innerHeight - viewport.height > 120) keyboardSettleUntil = performance.now() + 700;
      window.setTimeout(positionGate, 120);
    });
  });

  links.forEach((link) => link.addEventListener('click', (event) => {
    const index = links.indexOf(link);
    if (!unlocked && index > 1) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!gateOpen) openGate();
      else if (!hasCompleteCode()) {
        feedback.textContent = 'input code first';
        digits.find((input) => !input.value)?.focus({ preventScroll:true });
      }
    }
  }, true));

  const validateCode = () => {
    if (!hasCompleteCode() || lock.dataset.state === 'success') return;
    if (enteredCode() !== ACCESS_CODE) {
      setState('failed');
      feedback.textContent = 'input correct code';
      playBibitStocksSound(bibitStocksErrorAudio);
      digits.forEach((input) => { input.value = ''; });
      syncDigits();
      digits[0].focus({ preventScroll:true });
      return;
    }
    setState('success');
    feedback.textContent = 'happy reading :)';
    playBibitStocksSound(bibitStocksUnlockAudio);
    digits.forEach((input) => { input.value = ''; });
    syncDigits();
    successTimer = window.setTimeout(() => {
      unlocked = true;
      closeGate();
      window.dispatchEvent(new Event('scroll'));
    }, 1400);
  };
  document.addEventListener('pointerdown', (event) => {
    if (lock.dataset.state !== 'failed' || event.target.closest('.case-lock__feedback')) return;
    feedback.textContent = '';
    setState('default');
  });
  const enterDigits = (value, startAt = 0) => {
    const numbers = value.replace(/\D/g, '').slice(0, digits.length - startAt);
    [...numbers].forEach((number, index) => { digits[startAt + index].value = number; });
    syncDigits();
    const nextEmpty = digits.find((input) => !input.value);
    (nextEmpty || digits.at(-1))?.focus({ preventScroll:true });
    feedback.textContent = '';
    setState(hasCompleteCode() ? 'filled' : 'default');
    if (hasCompleteCode()) validateCode();
  };
  digits.forEach((input, index) => {
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(-1);
      if (!input.value) digits.slice(index + 1).forEach((next) => { next.value = ''; });
      syncDigits();
      if (input.value && index < digits.length - 1) digits[index + 1].focus({ preventScroll:true });
      feedback.textContent = '';
      setState(hasCompleteCode() ? 'filled' : 'default');
      if (index === digits.length - 1 && hasCompleteCode()) validateCode();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !input.value && index > 0) digits[index - 1].focus({ preventScroll:true });
      if (event.key === 'ArrowLeft' && index > 0) digits[index - 1].focus({ preventScroll:true });
      if (event.key === 'ArrowRight' && index < digits.length - 1 && !digits[index + 1].disabled) digits[index + 1].focus({ preventScroll:true });
      if (event.key === 'Enter') {
        event.preventDefault();
        if (hasCompleteCode()) validateCode();
      }
    });
    input.addEventListener('paste', (event) => {
      const pasted = event.clipboardData?.getData('text') || '';
      if (!pasted) return;
      event.preventDefault();
      enterDigits(pasted, index);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  const showTooltip = (target, event) => {
    tooltip.textContent = target.dataset.lockTip || '';
    const box = target.getBoundingClientRect();
    const x = event && Number.isFinite(event.clientX) ? event.clientX : box.left;
    const y = event && Number.isFinite(event.clientY) ? event.clientY : box.bottom;
    tooltip.style.left = `${x + 12}px`;
    tooltip.style.top = `${y + 20}px`;
    tooltip.classList.add('is-visible');
  };
  const canShowTooltip = window.matchMedia('(hover: hover) and (pointer: fine)');
  [...lock.querySelectorAll('[data-lock-tip]')].forEach((target) => {
    if (!canShowTooltip.matches) return;
    target.addEventListener('mouseenter', (event) => showTooltip(target, event));
    target.addEventListener('mousemove', (event) => showTooltip(target, event));
    target.addEventListener('mouseleave', () => {
      tooltip.classList.remove('is-visible');
    });
    target.addEventListener('focus', () => { if (canShowTooltip.matches) showTooltip(target); });
    target.addEventListener('blur', () => tooltip.classList.remove('is-visible'));
  });

  syncDigits();
  updateGate();
});

(() => {
  const SOUND_KEY = 'portfolio-sound-enabled';
  const THEME_KEY = 'portfolio-theme';
  const readStored = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  };
  // Every visit starts silent. Turning sound on lasts while the visitor moves
  // between pages in this tab, and never carries over to the next visit.
  const readSessionSound = () => {
    try {
      localStorage.removeItem(SOUND_KEY);
      return sessionStorage.getItem(SOUND_KEY) === 'true';
    } catch {
      return false;
    }
  };
  const preferences = {
    soundEnabled: readSessionSound(),
    theme: readStored(THEME_KEY, 'dark') === 'dark' ? 'dark' : 'light'
  };

  const updateTheme = () => {
    document.documentElement.dataset.siteTheme = preferences.theme;
    document.querySelectorAll('[data-site-logo]').forEach((logo) => {
      logo.src = preferences.theme === 'dark' ? 'assets/logo-dark.svg' : 'assets/logo-provided.svg';
    });
    document.querySelectorAll('img[data-theme-dark]').forEach((image) => {
      const lightSource = image.dataset.siteThemeLight || image.getAttribute('src');
      if (!image.dataset.siteThemeLight && lightSource) image.dataset.siteThemeLight = lightSource;
      const source = preferences.theme === 'dark' ? image.dataset.themeDark : lightSource;
      if (source && image.getAttribute('src') !== source) image.setAttribute('src', source);
    });
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = preferences.theme === 'dark' ? '#101215' : '#fafafa';
  };
  const announceChange = (source) => {
    window.dispatchEvent(new CustomEvent('site-settings-change', {
      detail: { soundEnabled: preferences.soundEnabled, theme: preferences.theme, source }
    }));
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };

  window.siteSettings = {
    get soundEnabled() { return preferences.soundEnabled; },
    get theme() { return preferences.theme; },
    toggleSound() {
      preferences.soundEnabled = !preferences.soundEnabled;
      try { sessionStorage.setItem(SOUND_KEY, String(preferences.soundEnabled)); } catch {}
      renderControls();
      announceChange('sound');
    },
    toggleTheme() {
      preferences.theme = preferences.theme === 'light' ? 'dark' : 'light';
      save(THEME_KEY, preferences.theme);
      updateTheme();
      renderControls();
      announceChange('theme');
    }
  };

  const shortcutTargets = new Map();
  const isTypingTarget = (target) => target instanceof HTMLElement && (
    target.isContentEditable ||
    target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="searchbox"]')
  );
  const clearShortcutState = (key) => {
    const keycap = shortcutTargets.get(key);
    if (!keycap) return;
    keycap.classList.remove('is-pressed');
    shortcutTargets.delete(key);
  };
  document.addEventListener('keydown', (event) => {
    if (
      event.defaultPrevented || event.repeat || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      isTypingTarget(event.target)
    ) return;

    const key = event.key.toLowerCase();
    if (key === 's') {
      event.preventDefault();
      window.siteSettings.toggleSound();
    } else if (key === 'm') {
      event.preventDefault();
      window.siteSettings.toggleTheme();
    } else {
      return;
    }

    const keycap = document.querySelector(`[data-site-shortcut="${key}"]`);
    if (keycap) {
      keycap.classList.add('is-pressed');
      shortcutTargets.set(key, keycap);
    }
  });
  document.addEventListener('keyup', (event) => clearShortcutState(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    for (const key of shortcutTargets.keys()) clearShortcutState(key);
  });

  const renderControls = () => {
    document.querySelectorAll('[data-site-setting="sound"]').forEach((button) => {
      const enabled = preferences.soundEnabled;
      button.setAttribute('aria-pressed', String(enabled));
      button.setAttribute('aria-label', enabled ? 'turn sound off' : 'turn sound on');
      button.dataset.tip = enabled ? 'turn off' : 'turn on';
    });
    document.querySelectorAll('[data-site-setting="theme"]').forEach((button) => {
      const dark = preferences.theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'switch to light mode' : 'switch to dark mode');
      const label = button.querySelector('.site-setting__label');
      if (label) label.textContent = dark ? 'dark' : 'light';
      button.dataset.tip = dark ? 'switch light' : 'switch dark';
    });
  };

  const initializeControls = () => {
    updateTheme();
    let tooltip = document.getElementById('hover-tooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.className = 'hover-tooltip';
      tooltip.id = 'hover-tooltip';
      tooltip.setAttribute('role', 'status');
      document.body.appendChild(tooltip);
    }
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    document.querySelectorAll('[data-site-setting="sound"]').forEach((button) => {
      button.addEventListener('click', () => window.siteSettings.toggleSound());
    });
    document.querySelectorAll('[data-site-setting="theme"]').forEach((button) => {
      button.addEventListener('click', () => window.siteSettings.toggleTheme());
    });
    document.querySelectorAll('[data-site-setting]').forEach((button) => {
      button.setAttribute('aria-describedby', tooltip.id);
      // The home page routes footer controls through its existing CTA hover state.
      if (button.hasAttribute('data-state')) return;
      const move = (event) => {
        tooltip.style.left = `${event.clientX + 12}px`;
        tooltip.style.top = `${event.clientY + 20}px`;
      };
      button.addEventListener('mouseenter', (event) => {
        if (!canHover.matches) return;
        tooltip.textContent = button.dataset.tip || '';
        move(event);
        tooltip.classList.add('is-visible');
      });
      button.addEventListener('mousemove', (event) => {
        if (!canHover.matches) return;
        tooltip.textContent = button.dataset.tip || '';
        move(event);
        tooltip.classList.add('is-visible');
      });
      button.addEventListener('mouseleave', () => tooltip.classList.remove('is-visible'));
      button.addEventListener('focus', () => {
        if (!canHover.matches) return;
        const bounds = button.getBoundingClientRect();
        tooltip.textContent = button.dataset.tip || '';
        tooltip.style.left = `${bounds.left + 12}px`;
        tooltip.style.top = `${bounds.bottom + 20}px`;
        tooltip.classList.add('is-visible');
      });
      button.addEventListener('blur', () => tooltip.classList.remove('is-visible'));
    });
    renderControls();
  };

  updateTheme();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeControls, { once: true });
  else initializeControls();

  // iOS Safari ignores user-scalable=no, so stop its pinch gestures directly.
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((type) => {
    document.addEventListener(type, (event) => event.preventDefault(), { passive: false });
  });
  document.addEventListener('touchmove', (event) => {
    if (event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_KEY) return;
    preferences.theme = event.newValue === 'dark' ? 'dark' : 'light';
    updateTheme();
    renderControls();
    announceChange();
  });
})();

(() => {
  const links = [...document.querySelectorAll('[data-detail-tip]')];
  if (!links.length) return;
  const tooltip = document.createElement('div');
  tooltip.className = 'detail-hover-tooltip';
  tooltip.id = 'detail-hover-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  document.body.appendChild(tooltip);
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  let activeLink = null;
  const positionAt = (x, y) => {
    tooltip.style.left = `${x + 12}px`;
    tooltip.style.top = `${y + 20}px`;
  };
  const show = (link, event) => {
    activeLink = link;
    tooltip.textContent = link.dataset.detailTip || '';
    if (event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      positionAt(event.clientX, event.clientY);
    } else {
      const bounds = link.getBoundingClientRect();
      positionAt(bounds.left, bounds.bottom);
    }
    tooltip.classList.add('is-visible');
  };
  const hide = (link) => {
    if (activeLink !== link) return;
    activeLink = null;
    tooltip.classList.remove('is-visible');
  };
  links.forEach((link) => {
    link.setAttribute('aria-describedby', tooltip.id);
    link.addEventListener('mouseenter', (event) => { if (canHover.matches) show(link, event); });
    link.addEventListener('mousemove', (event) => {
      if (!canHover.matches) return;
      if (activeLink !== link) show(link, event);
      else positionAt(event.clientX, event.clientY);
    });
    link.addEventListener('mouseleave', () => hide(link));
    link.addEventListener('focus', () => { if (canHover.matches) show(link); });
    link.addEventListener('blur', () => hide(link));
  });
})();

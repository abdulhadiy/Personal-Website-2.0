document.addEventListener('DOMContentLoaded', () => {
  const reader = document.querySelector('.native-reader');
  const sidebar = document.querySelector('.native-sidebar');
  const links = [...document.querySelectorAll('.native-nav a')];
  const sections = [...document.querySelectorAll('.native-section[id]')];
  if (!reader || !sections.length) return;
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  if (navigationType === 'reload') {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo({ top:0, left:0, behavior:'auto' });
  }
  const nav = links[0]?.closest('.native-nav');
  let activeId = null;
  const activate = (id) => {
    links.forEach((link) => link.setAttribute('aria-current', String(link.hash === `#${id}`)));
    if (activeId === id) return;
    activeId = id;
    if (!nav || !window.matchMedia('(max-width: 1040px)').matches) return;
    const activeLink = links.find((link) => link.hash === `#${id}`);
    if (!activeLink) return;
    const navBounds = nav.getBoundingClientRect();
    const linkBounds = activeLink.getBoundingClientRect();
    const leftEdge = navBounds.left + 4;
    const rightEdge = navBounds.right - 4;
    const offset = linkBounds.left < leftEdge
      ? linkBounds.left - leftEdge
      : linkBounds.right > rightEdge
        ? linkBounds.right - rightEdge
        : 0;
    if (Math.abs(offset) > 1) nav.scrollBy({ left:offset, behavior:'smooth' });
  };
  const updateIndicator = () => {
    const readerScrolls = reader.scrollHeight > reader.clientHeight + 1;
    const scrollTop = readerScrolls ? reader.scrollTop : window.scrollY;
    const viewportHeight = readerScrolls ? reader.clientHeight : window.innerHeight;
    const totalHeight = readerScrolls ? reader.scrollHeight : document.documentElement.scrollHeight;
    if (scrollTop + viewportHeight >= totalHeight - 1) {
      activate(sections[sections.length - 1].id);
      return;
    }
    const readingPoint = scrollTop + viewportHeight * .28;
    const active = sections.reduce((current, section) => {
      const sectionTop = readerScrolls ? section.offsetTop : section.getBoundingClientRect().top + window.scrollY;
      return sectionTop <= readingPoint ? section : current;
    }, sections[0]);
    activate(active.id);
  };
  links.forEach((link) => link.addEventListener('click', (event) => {
    event.preventDefault();
    const section = document.querySelector(link.hash);
    if (!section) return;
    if (reader.scrollHeight > reader.clientHeight + 1) {
      reader.scrollTo({ top: section.offsetTop, behavior: 'smooth' });
    } else {
      const mobileHeaderOffset = window.matchMedia('(max-width: 1040px)').matches ? (sidebar?.getBoundingClientRect().height || 0) + 12 : 0;
      window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - mobileHeaderOffset, behavior: 'smooth' });
    }
  }));
  reader.addEventListener('scroll', updateIndicator, { passive: true });
  window.addEventListener('scroll', updateIndicator, { passive: true });
  window.addEventListener('resize', updateIndicator);
  if (navigationType === 'reload' && !window.location.hash) {
    window.addEventListener('pageshow', () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      updateIndicator();
    }, { once: true });
  }
  updateIndicator();
});

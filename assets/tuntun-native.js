document.addEventListener('DOMContentLoaded', () => {
  const reader = document.querySelector('.native-reader');
  const links = [...document.querySelectorAll('.native-nav a')];
  const sections = [...document.querySelectorAll('.native-section[id]')];
  if (!reader || !sections.length) return;
  const activate = (id) => links.forEach((link) => link.setAttribute('aria-current', String(link.hash === `#${id}`)));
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
      window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
    }
  }));
  reader.addEventListener('scroll', updateIndicator, { passive: true });
  window.addEventListener('scroll', updateIndicator, { passive: true });
  window.addEventListener('resize', updateIndicator);
  updateIndicator();
});

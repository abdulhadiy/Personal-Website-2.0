document.addEventListener("DOMContentLoaded", () => {
  const reader = document.querySelector(".case-reader");
  const links = [...document.querySelectorAll(".section-nav a[data-target]")];
  const markers = [...document.querySelectorAll(".scroll-marker")];
  if (!reader || !links.length || !markers.length) return;
  const setActive = (id) => links.forEach((link) => link.setAttribute("aria-current", String(link.dataset.target === id)));
  links.forEach((link) => link.addEventListener("click", (event) => {
    event.preventDefault();
    const marker = document.getElementById(link.dataset.target);
    if (!marker) return;
    reader.scrollTo({ top: marker.offsetTop, behavior: "smooth" });
    setActive(link.dataset.target);
  }));
  const updateIndicator = () => {
    const readingPoint = reader.scrollTop + reader.clientHeight * .28;
    const active = markers.reduce((current, marker) => marker.offsetTop <= readingPoint ? marker : current, markers[0]);
    setActive(active.id);
  };
  reader.addEventListener("scroll", updateIndicator, { passive: true });
  window.addEventListener("resize", updateIndicator);
  updateIndicator();
});

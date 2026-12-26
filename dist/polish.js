(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = [...document.querySelectorAll('[data-soft-reveal]')];
  if (!items.length) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-shown');
      observer.unobserve(entry.target);
    });
  }, {threshold:0.1});
  items.forEach(item => {
    if (item.getBoundingClientRect().top < innerHeight) item.classList.add('is-shown');
    observer.observe(item);
  });
  document.documentElement.classList.add('soft-reveal-ready');
})();

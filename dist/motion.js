(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
  const selectors = [
    '.reveal', '.section-heading', '.service', '.process-grid article',
    '.project-card', '.service-section .service-side', '.service-section .service-copy',
    '.founder-intro', '.automation-section', '.lajpal-section', '.journey-section',
    '.client-work', '.founder-values', '.founder-connect-inner',
    '.clients-hero', '.services-page-hero', '.services-close', '.clients-cta',
    '.studio-section-heading', '.studio-project', '.studio-founder-photo', '.studio-founder-copy'
  ].join(',');
  const items = [...new Set(document.querySelectorAll(selectors))];
  const visuals = [...document.querySelectorAll(
    '.hero-visual, .founder-portrait, .scroll-story-visual, .project-screenshot, .founder-hero .founder-portrait'
  )];
  let observer;
  let frame = 0;
  let progress;
  let enabled = false;

  function update() {
    frame = 0;
    const height = window.innerHeight;
    const range = document.documentElement.scrollHeight - height;
    if (progress) progress.style.transform = 'scaleX(' + (range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0) + ')';
    if (!enabled || mobile.matches) return;
    for (const visual of visuals) {
      const rect = visual.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > height) continue;
      const position = (rect.top + rect.height / 2 - height / 2) / height;
      visual.style.setProperty('--motion-offset', Math.max(-18, Math.min(18, -position * 28)).toFixed(2) + 'px');
      if (visual.classList.contains('sculpture-stage')) {
        visual.style.setProperty('--art-angle', Math.max(-3, Math.min(3, -position * 5)).toFixed(2) + 'deg');
      }
    }
  }
  function requestUpdate() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }
  function reset() {
    observer?.disconnect();
    enabled = false;
    document.documentElement.classList.remove('motion-enabled');
    items.forEach(item => {
      item.classList.remove('motion-item', 'motion-visible');
      item.style.removeProperty('--motion-delay');
    });
    visuals.forEach(item => item.style.removeProperty('--motion-offset'));
    progress?.remove();
    progress = undefined;
  }
  function init() {
    reset();
    if (preference.matches || !('IntersectionObserver' in window)) return;
    enabled = true;
    progress = document.createElement('div');
    progress.className = 'page-scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('motion-visible');
        observer.unobserve(entry.target);
      }
    }, {threshold: 0.08, rootMargin: '0px 0px -4% 0px'});
    const viewport = window.innerHeight;
    items.forEach((item, index) => {
      // Keep anchor targets and anything already on screen immediately readable.
      item.classList.remove('reveal', 'reveal-delay');
      item.classList.add('motion-item');
      item.style.setProperty('--motion-delay', ((index % 3) * 65) + 'ms');
      if (item.getBoundingClientRect().top < viewport * .95) item.classList.add('motion-visible');
      else observer.observe(item);
    });
    document.documentElement.classList.add('motion-enabled');
    requestUpdate();
  }
  window.addEventListener('scroll', requestUpdate, {passive:true});
  window.addEventListener('resize', requestUpdate, {passive:true});
  preference.addEventListener('change', init);
  mobile.addEventListener('change', () => {
    if (mobile.matches) visuals.forEach(item => item.style.removeProperty('--motion-offset'));
    requestUpdate();
  });
  init();
})();

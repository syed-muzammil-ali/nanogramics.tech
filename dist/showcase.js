(() => {
  const image = document.getElementById('showcase-image');
  const title = document.getElementById('showcase-title');
  const count = document.getElementById('showcase-count');
  const buttons = [...document.querySelectorAll('[data-showcase]')];
  if (!image || !title || !count || !buttons.length) return;
  const slides = {
    pos: {src:'assets/hero-pos-post.svg', title:'Point of sale concept', alt:'Nanogramics point of sale software concept'},
    web: {src:'assets/projects/lajpal-brand-hub.png', title:'Lajpal Brand Hub website', alt:'Lajpal Brand Hub fashion storefront'},
    erp: {src:'assets/studio-erp.svg', title:'Business operations concept', alt:'Nanogramics ERP software concept'}
  };
  let active = 'pos';
  let generation = 0;
  async function select(key, index) {
    if (!slides[key]) return;
    const request = ++generation;
    if (key === active) return;
    const slide = slides[key];
    const preload = new Image();
    preload.src = slide.src;
    try { await preload.decode(); } catch { return; }
    if (request !== generation) return;
    active = key;
    image.classList.add('is-changing');
    image.src = slide.src;
    image.alt = slide.alt;
    image.parentElement.dataset.kind = key;
    title.textContent = slide.title;
    count.textContent = '0' + (index + 1) + ' / 03';
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showcase === key)));
    requestAnimationFrame(() => requestAnimationFrame(() => image.classList.remove('is-changing')));
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => void select(button.dataset.showcase, index)));
})();

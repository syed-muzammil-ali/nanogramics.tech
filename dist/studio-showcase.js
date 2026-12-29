(() => {
  const stage = document.querySelector('.studio-stage');
  if (!stage) return;
  const items = [
    {name:'Lajpal Brand Hub',type:'Website development',kind:'web',image:'assets/projects/lajpal-brand-hub.png',link:'clients.html#lajpal-brand-hub'},
    {name:'ATS Group Services',type:'Business website',kind:'web',image:'assets/projects/ats-group-services.png',link:'clients.html#ats-group-services'},
    {name:'POS system',type:'Software concept',kind:'software',image:'assets/hero-pos-post.svg',link:'clients.html#retail-pos'},
    {name:'ERP platform',type:'Software concept',kind:'software',image:'assets/studio-erp.svg',link:'clients.html#distribution-erp'}
  ];
  const image = stage.querySelector('.stage-image');
  const title = stage.querySelector('.stage-title');
  const address = stage.querySelector('.stage-address');
  const link = document.querySelector('.stage-link');
  const buttons = [...document.querySelectorAll('[data-stage-index]')];
  const finePointer = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  stage.addEventListener('pointermove', event => {
    if (!finePointer.matches || event.pointerType === 'touch') return;
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    stage.style.setProperty('--tilt-x', (2 - y * 4).toFixed(2) + 'deg');
    stage.style.setProperty('--tilt-y', (x * 4).toFixed(2) + 'deg');
  }, {passive:true});
  stage.addEventListener('pointerleave', () => {
    stage.style.removeProperty('--tilt-x');
    stage.style.removeProperty('--tilt-y');
  });
  let current = 0, request = 0;
  async function select(index) {
    if (!items[index]) return;
    const token = ++request;
    if (index === current) return;
    const item = items[index], preload = new Image();
    preload.src = item.image;
    try { await preload.decode(); } catch { return; }
    if (token !== request) return;
    current = index;
    image.src = item.image;
    image.alt = item.name + (item.kind === 'software' ? ' illustrative interface' : ' website preview');
    stage.dataset.kind = item.kind;
    title.textContent = item.name + ' / ' + item.type;
    address.textContent = item.name;
    link.href = item.link;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => void select(index)));
})();

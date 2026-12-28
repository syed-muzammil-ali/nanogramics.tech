(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.createElement('div');
  sky.className = 'day-sky';
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = '<div class="sky-stars"></div><div class="sky-sun"><span class="sky-sun-label">NG</span><img src="assets/nanogramics-mark.svg" alt=""></div><div class="sky-moon"></div>';
  document.body.prepend(sky);
  // Top and horizon colours follow the position in the page.
  const stops = [
    [0,    '#f7f4ee', '#e9dfcb', '#faf8f2', '#dedbd0'],
    [.24,  '#eedbbf', '#e6bf94', '#f3e4ce', '#d8bc9b'],
    [.46,  '#d88d70', '#b96860', '#e3aa89', '#ae7161'],
    [.65,  '#494159', '#272b43', '#51465d', '#625971'],
    [.82,  '#171a29', '#10131d', '#202435', '#36394b'],
    [1,    '#090b10', '#08090c', '#151820', '#292d38']
  ];
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const blend = (a, b, t) => 'rgb(' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)).join(',') + ')';
  const clamp = x => Math.min(1, Math.max(0, x));
  let frame = 0;
  function update() {
    frame = 0;
    const range = root.scrollHeight - innerHeight;
    const p = reduced.matches || range <= 0 ? 0 : clamp(scrollY / range);
    let i = 0;
    while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1], t = clamp((p - a[0]) / (b[0] - a[0]));
    for (const [index, name] of [[1,'--sky-top'],[2,'--sky-horizon'],[3,'--cycle-surface'],[4,'--cycle-line']]) {
      document.body.style.setProperty(name, blend(a[index], b[index], t));
    }
    const colour = rgb(a[1]).map((v, n) => v + (rgb(b[1])[n] - v) * t);
    const light = (colour[0] * .2126 + colour[1] * .7152 + colour[2] * .0722) > 125;
    root.classList.toggle('cycle-dark', !light);
    document.body.style.setProperty('--sun-x', (76 - 64 * clamp(p / .72)) + '%');
    document.body.style.setProperty('--sun-y', (17 + 72 * Math.pow(clamp(p / .72), 1.55)) + '%');
    document.body.style.setProperty('--sun-opacity', String(1 - clamp((p - .57) / .15)));
    document.body.style.setProperty('--moon-opacity', String(clamp((p - .63) / .19)));
    document.body.style.setProperty('--moon-y', (69 - 44 * clamp((p - .63) / .37)) + '%');
    document.body.style.setProperty('--star-opacity', String(clamp((p - .62) / .23)));
    document.body.style.setProperty('--daylight', String(1 - clamp(p / .65)));
  }
  function request() { if (!frame) frame = requestAnimationFrame(update); }
  addEventListener('scroll', request, {passive:true});
  addEventListener('resize', request);
  addEventListener('load', request);
  reduced.addEventListener('change', request);
  update();
})();

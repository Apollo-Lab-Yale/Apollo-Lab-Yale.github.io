'use strict';
document.addEventListener('keydown',e=>{ if(e.key==='Tab') document.body.classList.add('keyboard') });
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = document.querySelector('.menu');
const pages = document.querySelector('#main-pages');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  pages.classList.toggle('open',open);
}
menu.addEventListener('click',()=>setMenu(!pages.classList.contains('open')));
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape' && pages.classList.contains('open')) {setMenu(false);menu.focus()}
});
document.addEventListener('click',ev=>{
  if(!ev.target.closest('.mast')) setMenu(false);
});


// Keep native details semantics and let the browser activate summaries by keyboard.
// Measure the rendered content each time so wrapping text and media can resize freely.
const panels = new WeakMap();
const glide = 'cubic-bezier(.22,.78,.24,1)';
for (const summary of document.querySelectorAll('details > summary')) {
  const panel = summary.parentElement;
  summary.addEventListener('click', event => {
    if (event.defaultPrevented || event.target.closest('a,button')) return;
    if (reduced.matches || !panel.animate) return;
    event.preventDefault();
    const previous = panels.get(panel);
    const opening = !panel.open || panel.hasAttribute('data-closing');
    const start = panel.getBoundingClientRect().height;
    const content = [...panel.children].filter(el => el !== summary);
    const alpha = previous && content.length ? getComputedStyle(content[0]).opacity : (opening ? 0 : 1);
    previous?.cancel();

    panel.toggleAttribute('data-closing', !opening);
    panel.setAttribute('data-moving', '');
    panel.open = true;
    const style = getComputedStyle(panel);
    const end = opening ? panel.getBoundingClientRect().height :
      summary.getBoundingClientRect().height + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const duration = Math.min(540, 255 + Math.abs(start - end) * .26);
    const slide = panel.animate([{ height: start + 'px' }, { height: end + 'px' }],
      { duration, easing: opening ? glide : 'cubic-bezier(.45,.06,.22,1)', fill: 'both' });
    const fades = content.map(el => el.animate([
      { opacity: alpha, transform: opening && !previous ? 'translateY(-7px)' : 'none' },
      { opacity: opening ? 1 : 0, transform: opening ? 'none' : 'translateY(-5px)' }
    ], { duration: duration * (opening ? .86 : .64), delay: opening && !previous ? 45 : 0,
      easing: 'ease-out', fill: 'both' }));
    const cancel = () => {
      slide.cancel();
      fades.forEach(fade => fade.cancel());
    };
    const finish = () => {
      if (panels.get(panel)?.slide !== slide) return;
      panel.open = opening;
      panel.removeAttribute('data-closing');
      panel.removeAttribute('data-moving');
      panels.delete(panel);
      cancel();
    };
    panels.set(panel, { slide, cancel });
    slide.onfinish = finish;
  });
}
reduced.addEventListener('change', () => {
  for (const el of document.querySelectorAll('[data-moving]')) panels.get(el)?.slide.finish();
});

const viewer = document.getElementById('source-figure');
if (viewer) {
  const img = viewer.querySelector('img');
  const film = viewer.querySelector('video');
  const swap = viewer.querySelector('[data-switch]');
  let figure;
  swap.addEventListener('click', () => {
    const showFilm = film.hidden;
    swap.textContent = showFilm ? 'Original figure' : 'Animation';
    film.hidden = !showFilm;
    img.hidden = showFilm;
    if (showFilm) {
      film.play().catch(() => {});
    } else {
      film.pause();
      img.src = figure;
    }
    if (!reduced.matches) (showFilm ? film : img).animate?.([{ opacity: .35 }, { opacity: 1 }], 240);
  });
  for (const plate of document.querySelectorAll('.plate')) {
    plate.addEventListener('click', () => {
      const { name, movie, original } = plate.dataset;
      viewer.querySelector('h3').textContent = name;
      figure = original;
      swap.hidden = !(movie && original);
      swap.textContent = 'Original figure';
      img.alt = name;
      img.hidden = !!movie;
      film.hidden = !movie;
      if (movie) {
        film.setAttribute('aria-label', name);
        film.poster = plate.querySelector('video').poster;
        film.src = movie;
      } else {
        img.src = original;
      }
      viewer.showModal();
      refresh();
      if (movie) film.play().catch(() => {});
    });
  }
  function dismiss(event) {
    event.preventDefault();
    if (viewer.classList.contains('leaving')) return;
    if (reduced.matches || !viewer.animate) return viewer.close();
    viewer.classList.add('leaving');
    viewer.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(8px) scale(.988)' }],
      { duration: 200, easing: 'ease-in' }).onfinish = () => viewer.close();
  }
  viewer.addEventListener('cancel', dismiss);
  viewer.addEventListener('submit', dismiss);
  viewer.addEventListener('click', event => { if (event.target === viewer) dismiss(event); });
  viewer.addEventListener('close', () => {
    viewer.classList.remove('leaving');
    img.removeAttribute('src');
    film.pause();
    film.removeAttribute('src');
    film.load();
  });
}

// Playback follows what's actually on screen, including expanded research and news.
const inView = new Set();
const updates = new Map();
function observe(element, update) {
  updates.set(element, update);
  observer.observe(element);
}
const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting) inView.add(target);
    else inView.delete(target);
    updates.get(target)();
  }
}, {threshold: 0.1});
function visible(element) {
  return inView.has(element) && !document.hidden && !viewer?.open &&
    !element.closest('[hidden], details:not([open])');
}
function refresh() { for (const update of updates.values()) update(); }
document.addEventListener('visibilitychange', refresh);
document.addEventListener('toggle', refresh, true);
reduced.addEventListener('change', refresh);
viewer?.addEventListener('close', refresh);
for (const video of document.querySelectorAll('main video:not(dialog video)')) {
  observe(video, () => {
    if (visible(video) && !reduced.matches) {
      if (video.paused) video.play().catch(() => {});
    } else {
      video.pause();
    }
  });
}

for (const slider of document.querySelectorAll('.slider')) {
  const slides = [...slider.querySelectorAll(':scope > .slide')];
  if (slides.length < 2) continue;
  let current = 0, hover = false, timer;
  let autoplay = slider.hasAttribute('data-auto') && !reduced.matches;
  const controls = document.createElement('div');
  controls.className = 'controls';
  const arrow = '<svg viewBox="0 0 32 18" aria-hidden="true"><path d="M1 9h29m-8-8 8 8-8 8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  controls.innerHTML = `<button aria-label="Previous" data-step="-1">${arrow}</button>
    <span aria-live="polite"></span><button aria-label="Next" data-step="1">${arrow}</button>`;
  const count = controls.querySelector('span');
  const pause = document.createElement('button');
  pause.className = 'pause';
  const progress = document.createElement('i');
  progress.setAttribute('aria-hidden', 'true');
  if (slider.hasAttribute('data-auto')) controls.prepend(pause);
  slider.append(controls);
  const number = n => String(n).padStart(2, '0');
  function sync() {
    const label = autoplay ? 'Pause' : 'Play';
    if (pause.firstChild?.textContent !== label) pause.replaceChildren(label, progress);
    pause.setAttribute('aria-label', label + ' slideshow');
    count.setAttribute('aria-live', autoplay ? 'off' : 'polite');
    if (!autoplay) {
      timer?.cancel();
      timer = null;
      return;
    }
    if (!timer) {
      timer = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 7600);
      timer.onfinish = () => { timer = null; show(current + 1); };
    }
    if (visible(slider) && !hover) timer.play();
    else timer.pause();
  }
  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((item, i) => {
      item.hidden = item.inert = i !== current;
    });
    count.textContent = number(current+1) + ' / ' + number(slides.length);
    slider.querySelectorAll('video').forEach(video => updates.get(video)());
    sync();
  }
  for (const b of controls.querySelectorAll('[data-step]')) {
    b.onclick = () => { autoplay = false; show(current + Number(b.dataset.step)); };
  }
  pause.onclick = () => { autoplay = !autoplay; hover = false; sync(); };
  slider.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hover = true; sync(); } });
  slider.addEventListener('pointerleave', () => { hover = false; sync(); });
  slider.addEventListener('focusin', e => { if (e.target !== pause) { autoplay = false; sync(); } });
  slider.addEventListener('keydown', e => {
    if (e.target.tagName === 'VIDEO') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      autoplay = false;
      const inside = e.target.closest('.slide');
      show(current + (e.key === 'ArrowRight' ? 1 : -1));
      if (inside) slides[current].querySelector('a,button')?.focus({preventScroll: true});
    }
  });
  let touch;
  slider.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('.controls,video[controls]') ? event.touches[0] : null;
  }, { passive: true });
  slider.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX, dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(46, 1.6 * Math.abs(dy))) {
      autoplay = false;
      show(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  reduced.addEventListener('change', () => { if (reduced.matches) autoplay = false; sync(); });
  observe(slider, sync);
  show(0);
}

const form = document.querySelector('#filters');
if (form) {
  const items = [...document.querySelectorAll('[data-entry]')];
  const groups = document.querySelectorAll('[data-group]');
  const authors = document.getElementById('author-list');
  const output = document.querySelector('output[form="filters"]');
  if (authors) {
    const names = new Set(items.flatMap(el => el.dataset.authors.split(',').map(s => s.trim())));
    for (const name of [...names].filter(Boolean).sort()) authors.append(new Option(name, name));
  }
  const text = items.map(el => [el.querySelector('.story-title')?.textContent, el.querySelector('.story-body')?.textContent].join(' ').replace(/\s+/g,' ').toLowerCase());
  let lastQuery;
  function filter() {
    const values = new FormData(form);
    const query = (values.get('author') || values.get('search') || '').trim().toLowerCase();
    const state = new URLSearchParams(values).toString();
    if (state === lastQuery) return;
    if (lastQuery !== undefined && !reduced.matches) {
      form.nextElementSibling?.animate?.([{opacity: .58, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
        {duration: 240, easing: glide});
    }
    lastQuery = state;
    let count = 0;
    items.forEach((item, i) => {
      const data = item.dataset;
      const matches = ['year','type','thread','venue'].every(key =>
        !values.get(key) || data[key]?.split('|').some(option => option.trim() === values.get(key))
      );
      item.hidden = !(matches && (authors ? data.authors.toLowerCase() : text[i]).includes(query));
      if (!item.hidden) count++;
    });
    for (const group of groups) group.hidden = !group.querySelector('[data-entry]:not([hidden])');
    if (authors) {
      output.hidden = count > 0;
      output.textContent = count ? '' : 'No matching papers';
    } else {
      output.textContent = count ? count + (count === 1 ? ' story' : ' stories') : 'No matching stories';
    }
  }
  form.addEventListener('input', filter);
  form.addEventListener('change', filter);
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', () => requestAnimationFrame(filter));
  window.addEventListener('pageshow', filter);
  filter();
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = button.closest('article').id;
    try {
      await navigator.clipboard.writeText(url.href);
      button.textContent = 'Copied';
      if (!reduced.matches) button.animate?.([{opacity: 0, transform: 'translateY(3px)'}, {opacity: 1, transform: 'none'}], {duration: 220, easing: glide});
      setTimeout(() => { button.textContent = 'Copy Link'; }, 1800);
    } catch {
      window.prompt('Copy this link', url.href);
    }
  });
}

function revealLink() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (!target) return;
  if (target.hidden && target.matches('[data-entry]')) form?.reset();
  const panel = target.closest('details');
  if (panel) {
    panels.get(panel)?.cancel();
    panels.delete(panel);
    panel.removeAttribute('data-closing');
    panel.removeAttribute('data-moving');
    panel.open = true;
  }
  if (panel || target.matches('.person,.paper')) {
    requestAnimationFrame(() => target.scrollIntoView({block:'start', behavior:'instant'}));
  }
}
window.addEventListener('hashchange', revealLink);
revealLink();

async function setupStudy(button){
  const response=await fetch(button.dataset.cloud);
  if(!response.ok)throw new Error('Point cloud unavailable');
  const cloud=new DataView(await response.arrayBuffer());
  const canvas=button.querySelector('canvas'), ctx=canvas.getContext('2d');
  const frames=[...button.querySelectorAll('[data-station]')].map(el=>[el,Number(el.dataset.station)]);
  const palette=getComputedStyle(button).getPropertyValue('--cloud-colors').trim();
  const colors=palette ? palette.split(/\s+/) : frames.length ? ['#235590','#0a2549','#be4a00'] : ['#1b56bb','#092652','#d25400'];
  for(let i=0;i<cloud.byteLength;i+=6){
    const group=cloud.getUint8(i+4), shade=cloud.getUint8(i+5)/255;
    const r=(group===0?1.05:1.55)+shade*1.1;
    ctx.fillStyle=colors[group];
    ctx.globalAlpha=Math.min(1,.23+shade*.86);
    ctx.beginPath();
    ctx.arc(cloud.getUint16(i,true)/5,cloud.getUint16(i+2,true)/5,r,0,2*Math.PI);
    ctx.fill();
  }
  button.classList.add('ready');
  let goal=1,position=1,renderFrame=null,pinned=false;
  function move(){
    position+=(goal-position)*.145;
    if(reduced.matches||Math.abs(goal-position)<.001)position=goal;
    button.style.setProperty('--sweep',position*100+'%');
    // Reveal whole coordinate frames as the scan crosses each origin.
    for(const [el,x] of frames){
      const t=Math.max(0,Math.min(1,(x-position+.064)/.085));
      el.style.opacity=t*t*(3-2*t);
    }
    renderFrame=goal===position ? null : requestAnimationFrame(move);
  }
  function sweep(next){goal=next;if(!renderFrame)renderFrame=requestAnimationFrame(move)}
  button.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches||pinned)return;
    const box=button.getBoundingClientRect();
    sweep(Math.min(1,Math.max(0,(e.clientX-box.left)/box.width)));
  });
  button.addEventListener('pointerleave',()=>sweep(pinned?0:1));
  button.addEventListener('click',()=>{
    pinned=!pinned;
    button.setAttribute('aria-pressed',String(pinned));
    sweep(pinned?0:1);
  });
}
const machine=document.querySelector('.specimen');
if(machine)setupStudy(machine).catch(()=>{machine.disabled=true});

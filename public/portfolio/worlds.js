'use strict';
(() => {
const $ = (s, n = document) => n.querySelector(s), $$ = (s, n = document) => [...n.querySelectorAll(s)];

// clock and copy
const time = $('time');
if (time) {
  const say = () => { time.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date()); };
  say(); setInterval(say, 20000);
}
const copy = $('#copy'), address = 'dixitnparmar9265@gmail.com';
copy.onclick = async () => {
  let ok = true;
  try { await navigator.clipboard.writeText(address); } catch {
    const t = document.createElement('textarea'); t.value = address; t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); copy.focus();
  }
  copy.textContent = $('#copied').textContent = ok ? 'Copied' : 'Select and copy it';
  setTimeout(() => { copy.textContent = 'Copy email'; $('#copied').textContent = ''; }, 2200);
};

if (!document.documentElement.classList.contains('move')) return;

const FRAMES = 24, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a + (b - a) * t;
const part = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// where each part of the open ring sits in the last frame: x of its right edge, y
const MARKS = /*marks*/{"stone": [0.642, 0.13], "head": [0.646, 0.256], "band": [0.781, 0.706], "pave": [0.778, 0.579]}/*end*/;

// A reel is 24 pictures of one object. They load when their world is near and are dropped when it is far.
class Reel {
  constructor(el) {
    this.name = el.dataset.reel; this.canvas = $('canvas', el); this.img = $('.thing img', el);
    this.ctx = this.canvas.getContext('2d'); this.frames = []; this.drawn = -1; this.on = false;
  }
  async load() {
    if (this.on || navigator.connection?.saveData) return; this.on = true;
    this.img.loading = 'eager';
    const order = [0, 23, 12, 6, 18, 3, 9, 15, 21]; for (let i = 0; i < FRAMES; i++) if (!order.includes(i)) order.push(i);
    const next = async () => {
      while (order.length && this.on) {
        const i = order.shift(), im = new Image(); im.src = `worlds/${this.name}/${String(i).padStart(2, '0')}.webp`;
        try { await im.decode(); } catch { continue; }
        const b = self.createImageBitmap ? await createImageBitmap(im) : im;
        if (!this.on) { b.close && b.close(); return; }
        this.frames[i] = b; if (Math.abs(i - this.want) < 4) { this.drawn = -1; wake(); }
      }
    };
    next(); next(); next();
  }
  drop() { if (!this.on) return; this.on = false; this.frames.forEach(b => b && b.close && b.close()); this.frames = []; this.drawn = -1; this.canvas.width = 1; this.canvas.style.visibility = 'hidden'; this.img.style.opacity = ''; }
  show(f) {
    this.want = Math.round(clamp(f) * (FRAMES - 1));
    let i = this.want, d = 0; while (d < FRAMES && !this.frames[i = this.want - d] && !this.frames[i = this.want + d]) d++;
    const b = this.frames[i]; if (!b) return;
    // the last picture is swapped for a sharper one while it holds still
    const end = i === FRAMES - 1 && this.img.complete && this.img.naturalWidth > 0;
    if (i !== this.drawn) {
      if (this.canvas.width !== b.width) { this.canvas.width = b.width; this.canvas.height = b.height; }
      this.ctx.clearRect(0, 0, b.width, b.height); this.ctx.drawImage(b, 0, 0); this.drawn = i;
    }
    this.canvas.style.visibility = end ? 'hidden' : 'visible'; this.img.style.opacity = end ? '' : '0';
  }
}

const intro = $('#intro'), iw = { i: $$('.w i', intro), end: $('.front .w', intro), me: $('.me', intro), plane: $('.plane', intro) };
const worlds = $$('.world').map(el => ({ el, thing: $('.thing', el), a: $('.stage .top', el), b: $('.stage .end', el), near: $('.near', el), story: $('.story', el), tags: $('.tags', el), reel: el.dataset.reel ? new Reel(el) : null, sky: el.id === 'about', now: null }));
const bars = $$('.bars a'), barBox = $('.bars'), cards = $$('.card img'), last = $('#contact .plane');
let vh, vw, wide, running = false, prev = 0;

function measure() {
  vh = intro.firstElementChild.offsetHeight; vw = document.documentElement.clientWidth; wide = vw >= innerHeight;
  const y = scrollY, top = n => n.getBoundingClientRect().top + y;
  for (const w of worlds) { w.top = top(w.el); w.h = w.el.offsetHeight; w.text = top(w.story) ; w.textH = w.story.offsetHeight; w.th = w.thing.offsetHeight; w.tw = w.thing.offsetWidth; w.aw = w.a.offsetWidth; w.dirty = true; }
  barBox.at = top(barBox); last.at = top(last.parentElement) + last.offsetTop; cards.forEach(c => c.at = top(c.parentElement.parentElement) + c.parentElement.offsetTop);
  for (const w of worlds) if (w.tags) for (const t of $$('b', w.tags)) {
    let [x, y] = MARKS[t.dataset.m] || [.7, .5]; const gap = w.tw * x + 20, room = (w.tw + vw) / 2 - 12 - t.offsetWidth, tight = gap > room;
    // a label with no room beside its part sits right above it, or inside the band
    if (t.dataset.m === 'band') { t.style.left = `${(w.tw - t.offsetWidth) / 2}px`; t.classList.add('bare'); y = .74; }
    else if (t.classList.contains('r')) { t.style.left = Math.min(gap, room) + 'px'; t.classList.toggle('bare', tight); if (tight) y -= .17; }
    else t.style.right = Math.min(gap, room) + 'px';
    t.style.top = `calc(${y * 100}% - 16px)`;
  }
  wake();
}
const move = (n, x, y, s = 1, r = 0) => { n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`; };

function world(w, y, k) {
  const live = y > w.top - vh * 1.1 && y < w.top + w.h;
  if (w.reel) { if (y > w.top - vh * 2.4 && y < w.top + w.h + vh * .6) w.reel.load(); else if (y < w.top - vh * 4 || y > w.top + w.h + vh * 2) w.reel.drop(); }
  if (!live) { w.now = null; return false; }
  const goal = (y - w.top) / vh;                       // 0 when the world fills the screen
  w.now = w.now === null ? goal : mix(w.now, goal, k);
  const p = w.now, open = (w.text - w.top) / vh - 1;   // the story starts to rise at this point
  const enter = clamp(1 + p), t = part(open + .06, open + .88, p), over = Math.max(0, w.textH / vh - 1);
  const late = clamp((p - open - 1) / (over || 1)) * over * vh;
  const cx = vw * .5, scale = mix(.82, 1, part(0, 1, enter)) * mix(1, wide ? (w.sky ? .8 : 1.06) : (w.sky ? .8 : .43 * vh / w.th), t);
  const sway = Math.sin(p * 2.1);
  let x = mix(0, wide ? -vw * .235 : 0, t), yy = mix(-vh * .3, 0, part(0, 1, enter)) + mix(0, wide ? 0 : -vh * (w.sky ? .2 : .235), t) - (wide ? 0 : late), r = mix(w.sky ? 0 : 7, 0, part(0, 1, enter));
  if (w.sky) { const f = part(.05, 1, enter); x += mix(-vw * 1.05, 0, f); yy += mix(vh * .3, 0, f) + sway * vh * .012; r = mix(-15, 0, f) + sway * 1.6; }
  w.thing.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  // giant words: in from the sides, out of the way of the story
  const inn = 1 - part(.25, 1, enter);
  move(w.a, -inn * vw * .5, wide ? -t * vh * .75 : (w.sky ? -t * vh * .03 : 0));
  move(w.b, inn * vw * .5 + (wide ? 0 : t * vw * 1.1), wide ? t * vh * .75 : 0);
  if (w.reel) w.reel.show((p + .55) / (open + .62));
  if (w.tags) w.tags.classList.toggle('on', p > open - .3 && t < (wide ? .2 : .08));
  if (w.near) {
    const q = (p + .15) / .95, vis = q > 0 && q < 1; w.near.style.visibility = vis ? 'visible' : 'hidden';
    if (vis) move(w.near, mix(vw * .74, vw * .52, q), mix(vh * 1.05, -vh * .62, q), 1, q * 60);
  }
  return Math.abs(goal - p) > .0006;
}

function tick(ts) {
  const y = scrollY, k = 1 - Math.pow(.0012, Math.min(.05, (ts - prev) / 1000 || .016)); prev = ts;
  let more = false;
  if (y < vh * 2) {
    const goal = y / vh; intro.now = intro.now == null ? goal : mix(intro.now, goal, k); more = Math.abs(goal - intro.now) > .0006;
    const p = intro.now, q = clamp(p / .75);
    iw.i.forEach((n, i) => { n.style.translate = `0 ${(-q * vh * [.05, .34, .12, .42, .2][i]).toFixed(1)}px`; });
    iw.me.style.transform = `translateX(-51.5%) translateY(${(q * vh * .05).toFixed(1)}px) scale(${mix(1, 1.16, q).toFixed(4)})`;
    move(iw.end, q * vw * .3, 0);
    move(iw.plane, q * vw * (wide ? .8 : 1.3), -q * vh * .2, mix(1, 1.35, q), -q * 10);
  }
  for (const w of worlds) more = world(w, y, k) || more;
  if (y > barBox.at - vh && y < barBox.at + vh) { const s = clamp((y + vh - barBox.at) / (vh * .7)); bars.forEach((b, i) => { const o = part(i * .12, .55 + i * .12, s); b.style.transform = `translate3d(${((i % 2 ? 1 : -1) * (1 - o) * 100).toFixed(2)}%,0,0)`; }); }
  cards.forEach((c, i) => { const q = (y - c.at) / vh; if (q > -1.1 && q < 1.1) move(c, 0, clamp(-q) * vh * .12, mix(.72, 1, part(0, 1, clamp(1 + q))), mix(i % 2 ? -12 : 12, 0, part(0, 1, clamp(1 + q)))); });
  if (y > last.at - vh * 1.2) { const q = part(0, 1, (y + vh - last.at) / (vh * .42)); move(last, mix(-vw * .9, 0, q), mix(vh * .2, 0, q), mix(.7, 1, q), mix(-18, 0, q)); }
  if (more) requestAnimationFrame(tick); else running = false;
}
function wake() { if (!running) { running = true; prev = 0; requestAnimationFrame(tick); } }
// glide to a nearby section, cut straight to a far one
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), to = a && $(a.getAttribute('href'));
  if (to) document.documentElement.style.scrollBehavior = Math.abs(to.getBoundingClientRect().top) < vh * 2.5 ? 'smooth' : 'auto';
});
addEventListener('scroll', wake, { passive: true });
let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(measure, 120); });
measure(); addEventListener('load', measure); document.fonts && document.fonts.ready.then(measure);
})();

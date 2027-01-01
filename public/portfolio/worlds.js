'use strict';
const $ = s => document.querySelector(s);

const time = $('time'), say = () => { time.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date()); };
say(); setInterval(say, 20000);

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

// The page's one moving part: the ring lifts apart once, when it is in full view and its pictures are ready.
// Nothing here runs while the page scrolls.
const ring = $('#parts');
if (window.IntersectionObserver && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  ring.classList.add('shut');
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; near.disconnect();
    const pics = [...ring.querySelectorAll('img')]; pics.forEach(i => { i.loading = 'eager'; });
    Promise.allSettled(pics.map(i => i.decode())).then(() => {
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); ring.classList.remove('shut'); } }, { threshold: .8 });
      seen.observe(ring);
    });
  }, { rootMargin: '120% 0px' });
  near.observe(ring);
}

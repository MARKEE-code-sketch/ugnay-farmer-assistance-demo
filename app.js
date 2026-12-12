(() => {
const { setupDemo } = globalThis.Ugnay;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let phase = 0;
const stages = [
  ['01 · Listening to the farmer', 'A farmer’s account comes first.', 'The conversation is one part of the evidence.'],
  ['02 · Connecting the evidence', 'Two dispatched. One acknowledged.', 'The signed receipt agrees with the farmer’s account.'],
  ['03 · Preparing the next step', 'One bag needs an officer’s review.', 'A recommendation, with every source attached.'],
];

document.querySelectorAll('.waveform').forEach((wave) => {
  for (let i = 0; i < 35; i += 1) {
    const bar = document.createElement('i');
    bar.style.setProperty('--bar', `${8 + Math.abs(Math.sin(i * .8) * Math.cos(i * .31)) * 30}px`);
    bar.style.setProperty('--delay', `${(i % 9) * -.13}s`);
    wave.append(bar);
  }
});

function setMotion() {
  document.body.classList.toggle('motion-paused', paused);
  const button = document.getElementById('motion-toggle');
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', paused ? 'Resume page animations' : 'Pause page animations');
  button.textContent = paused ? '▶' : 'Ⅱ';
}
document.getElementById('motion-toggle').addEventListener('click', () => { paused = !paused; setMotion(); });
reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; setMotion(); });
setMotion();

setInterval(() => {
  if (paused || document.hidden) return;
  phase = (phase + 1) % stages.length;
  document.querySelectorAll('[data-hero-agent]').forEach((node, i) => node.classList.toggle('active', phase === i));
  document.querySelectorAll('.story-track>span').forEach((node, i) => node.classList.toggle('active', phase === i));
  document.getElementById('hero-call-label').textContent = stages[phase][0];
  document.getElementById('hero-finding-title').textContent = stages[phase][1];
  document.getElementById('hero-finding-copy').textContent = stages[phase][2];
}, 3800);

const carousel = document.getElementById('agent-carousel');
let carouselHeld = false;
let lastInteraction = 0;
function moveCarousel(direction, manual = false) {
  const card = carousel.querySelector('.specialist-card');
  const step = card.getBoundingClientRect().width + 18;
  const end = carousel.scrollWidth - carousel.clientWidth;
  const target = direction > 0 && carousel.scrollLeft >= end - 5 ? 0 : direction < 0 && carousel.scrollLeft <= 5 ? end : carousel.scrollLeft + step * direction;
  carousel.scrollTo({ left: target, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  if (manual) lastInteraction = Date.now();
}
document.getElementById('agent-prev').addEventListener('click', () => moveCarousel(-1, true));
document.getElementById('agent-next').addEventListener('click', () => moveCarousel(1, true));
carousel.addEventListener('scroll', () => {
  const width = carousel.querySelector('.specialist-card').getBoundingClientRect().width + 18;
  const position = Math.min(4, Math.round(carousel.scrollLeft / width) + 1);
  document.getElementById('agent-page').textContent = `0${position} / 04`;
}, { passive: true });
carousel.addEventListener('pointerenter', () => { carouselHeld = true; });
carousel.addEventListener('pointerleave', () => { carouselHeld = false; });
carousel.addEventListener('focusin', () => { carouselHeld = true; });
carousel.addEventListener('focusout', () => { carouselHeld = false; });
carousel.addEventListener('touchstart', () => { lastInteraction = Date.now(); }, { passive: true });
carousel.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); moveCarousel(event.key === 'ArrowRight' ? 1 : -1, true); }
});
setInterval(() => {
  const rect = carousel.getBoundingClientRect();
  if (!paused && !document.hidden && !carouselHeld && Date.now() - lastInteraction > 14000 && rect.top < innerHeight && rect.bottom > 0) moveCarousel(1);
}, 6500);

globalThis.Ugnay.setupCasePortal();
setupDemo();
})();

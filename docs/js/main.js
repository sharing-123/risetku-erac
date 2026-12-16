import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import DATA from '../data.js';
import { TEXT } from './text.js';
import { CHAPTERS } from './chapters.js';
import { createWorld } from './world.js';
import { replay, SETS } from './lab.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = localStorage.getItem('lang') || (navigator.languages.some(l => l.startsWith('id')) ? 'id' : 'en');
const facts = [];
const T = () => TEXT[lang];
const num = (x, d = 2) => x.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

$('#journey').innerHTML = CHAPTERS.map((c, i) => `
  <section class="chapter ${i % 2 ? 'right' : 'left'}" id="${c.id}" data-i="${i}">
    <article class="panel">
      <h2></h2><p class="body"></p>
      <div class="link"><h3></h3><p></p></div>
      ${c.id === 'meet' ? '<ol class="steps"></ol>' : '<dl></dl>'}<p class="source"></p>
    </article>
  </section>`).join('');
$('#ladder').innerHTML = CHAPTERS.map(c => `<li><a href="#${c.id}"><span></span></a></li>`).join('');

function ledger(i) {
  const c = CHAPTERS[i], f = facts[i], t = T();
  if (c.id === 'meet') return;
  const rows = [[t.size, measure(c.size)]];
  if (c.mass) rows.push([t.mass, c.mass]);
  if (c.formula) rows.push([t.formula, c.formula.replace(/\d+/g, '<sub>$&</sub>')]);
  if (f) {
    if (f.span) rows.push([t.span, `${num(f.span, 1)} Å`]);
    if (f.count > 5) rows.push([['trpv1', 'faah', 'cb1'].includes(c.id) ? t.residues : t.atoms, f.count]);
  }
  $(`#${c.id} dl`).innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + (f === undefined ? `<div class="wait">${t.loading}</div>` : f === null ? `<div class="wait">${t.failed}</div>` : '');
}

function measure(m) {
  const [k, unit] = [[1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm']].find(([k]) => m >= k * 0.999) || [1e-12, 'pm'];
  const v = m / k;
  return `${num(v, v < 10 ? 1 : 0)} ${unit}`;
}

const short = id => T().ch[id][0].split(',')[0].replace(/<[^>]+>/g, '');

function chart(values, colours, unit) {
  const all = values.flat(), min = Math.min(...all) - 3, max = Math.max(...all) + 3;
  const path = v => v.map((y, i) => `${i ? 'L' : 'M'}${(i / 19) * 560 + 30},${170 - ((y - min) / (max - min)) * 150}`).join('');
  return `<svg viewBox="0 0 620 200" role="img" aria-label="${unit}">${[min + 3, (min + max) / 2, max - 3].map(y => `<g class="grid"><line x1="30" x2="590" y1="${170 - ((y - min) / (max - min)) * 150}" y2="${170 - ((y - min) / (max - min)) * 150}"/><text x="0" y="${174 - ((y - min) / (max - min)) * 150}">${Math.round(y)}</text></g>`).join('')}${values.map((v, i) => `<path class="draw" d="${path(v)}" stroke="${colours[i]}"/>`).join('')}<text x="30" y="194">T1</text><text x="570" y="194">T20</text></svg>`;
}

function paint() {
  const t = T();
  document.documentElement.lang = lang;
  $$('[data-t]').forEach(el => { el.innerHTML = t[el.dataset.t]; });
  $$('#top nav a').forEach((a, i) => { a.textContent = t.nav[i]; });
  CHAPTERS.forEach((c, i) => {
    const [title, body, link, source] = t.ch[c.id], el = $(`#${c.id}`);
    $('h2', el).innerHTML = title;
    $('.body', el).textContent = body;
    $('.link h3', el).textContent = t.linkTitle;
    $('.link p', el).textContent = link;
    $('.source', el).textContent = source;
    $$('#ladder span')[i].textContent = short(c.id);
    ledger(i);
  });
  $('#meet .steps').innerHTML = t.steps.map(([a, b], i) => `<li${i === current ? ' class="on"' : ''}><button type="button" data-s="${i}"><b>${a}</b><span>${b}</span></button></li>`).join('');
  $('#outcome').innerHTML = Object.keys(SETS).map(k => `<option value="${k}">${t.opts[k]}</option>`).join('');
  $('#outcome').value = state.set;
  $$('.arm b').forEach((b, i) => { b.textContent = t.arms[i]; });
  const grades = [[139, 0, 1, 10, 0], [92, 0, 16, 41, 0]], totals = [150, 149];
  $('#grades').innerHTML = [0, 1, 2, 3, 4].map(g => `<div class="grade"><h3>${t.grade} ${g}</h3>${grades.map((arm, a) => `<p><i class="a${a}" style="--w:${arm[g] / totals[a]}"></i><span>${arm[g]}</span></p>`).join('')}</div>`).join('');
  $('#vitals').innerHTML = ['sbp', 'dbp', 'hr'].map((k, i) => `<figure><figcaption>${t.vit[i]}</figcaption>${chart([DATA.series[k].Paracetamol, DATA.series[k].Control], ['#e6bf74', '#46c79e'], t.vit[i])}</figure>`).join('');
  $('#method').innerHTML = t.method.map(m => `<li>${m}</li>`).join('');
  $$('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  report();
}

const state = { set: 'any', size: 150, seed: 7, result: null };
let current = 0;
addEventListener('step', e => { current = e.detail; $$('#meet .steps li').forEach((li, i) => li.classList.toggle('on', i === current)); });
function report() {
  const r = state.result, t = T();
  if (!r) return;
  $('#rr').textContent = num(r.rr);
  $('#band').textContent = `${num(r.low)} – ${num(r.high)}`;
  $('#obs').textContent = num(r.observed);
  const top = Math.max(1, r.ratios[1980]), bins = Array(44).fill(0);
  r.ratios.forEach(x => { if (x <= top) bins[Math.min(43, Math.floor((x / top) * 44))]++; });
  const tall = Math.max(...bins);
  $('#hist').innerHTML = `<svg viewBox="0 0 440 96" role="img" aria-label="${t.rr}">${bins.map((n, i) => `<rect x="${i * 10 + 1}" y="${80 - (n / tall) * 74}" width="8" height="${(n / tall) * 74}" class="${(i + 0.5) / 44 * top >= r.low && (i + 0.5) / 44 * top <= r.high ? 'in' : ''}"/>`).join('')}<line x1="${(r.observed / top) * 440}" x2="${(r.observed / top) * 440}" y1="0" y2="80"/><text x="0" y="94">0</text><text x="440" y="94" text-anchor="end">${num(top)}</text></svg>`;
}

let world = null;
function run() {
  state.set = $('#outcome').value;
  state.size = +$('#size').value;
  state.seed = +$('#seed').value || 1;
  state.result = replay(state);
  $('#sizeOut').textContent = state.size;
  report();
  const show = seen => $$('.arm output').forEach((o, i) => { o.textContent = `${seen[i]} / ${state.size}`; });
  if (world) world.trial.load(state.result, () => {}, show);
  else show([state.result.k1, state.result.k0]);
}

$('#refs').innerHTML = DATA.refs.map(([a, j, y, doi]) => `<li>${a} <i>${j}</i> ${y}. <a href="https://doi.org/${doi}" target="_blank" rel="noopener">${doi}</a></li>`).join('');
paint();
run();

$('#lang').addEventListener('click', e => {
  const l = e.target.dataset.l;
  if (!l) return;
  lang = l;
  localStorage.setItem('lang', l);
  paint();
});
$('#run').addEventListener('click', () => { $('#seed').value = +$('#seed').value + 1; run(); });
['#outcome', '#size', '#seed'].forEach(s => $(s).addEventListener('change', run));
$('#size').addEventListener('input', () => { $('#sizeOut').textContent = $('#size').value; });

const tags = $('#tags');
function labels(list) {
  while (tags.children.length < list.length) tags.append(document.createElement('span'));
  [...tags.children].forEach((el, i) => {
    const a = list[i];
    el.hidden = !a;
    if (!a) return;
    const name = a.arm !== undefined ? T().arms[a.arm] : a.key ? T().anchors[a.key] : a.name;
    const text = a.arm !== undefined ? `${name}<small>${num(a.rate * 100, 1)}% ${T().shivered.toLowerCase()}</small>` : a.length ? `${name}<small>${num(a.length)} Å</small>` : name;
    if (el.dataset.text !== text) { el.innerHTML = text; el.dataset.text = text; }
    el.style.transform = `translate(${a.x}px, ${a.y}px)`;
  });
}

const ghost = $('#ghost'), dot = $('#scaleDot'), cursor = $('#cursor');
let shownSize = '';
function scale(m) {
  const value = measure(m), key = value + lang;
  if (key === shownSize) return;
  shownSize = key;
  $('#scaleValue').textContent = value;
  $('#scaleTimes').textContent = `${Math.round(1.6 / m).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}× ${T().closer}`;
  dot.style.transform = `translateX(${gsap.utils.clamp(0, 100, ((0.204 - Math.log10(m)) / 10.204) * 100)}%)`;
}

const pointer = { x: -99, y: -99, at: { x: -99, y: -99 } };
if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; });

const tip = $('#tip');
function hover(h, at) {
  tip.hidden = !h || !at;
  if (tip.hidden) return;
  const t = T();
  let body;
  if (h.bead !== undefined) {
    const what = h.hit ? `${t.shivered}${h.grade ? `, ${t.grade.toLowerCase()} ${h.grade}` : ''}` : t.still;
    body = `${t.woman} ${h.index}<small>${t.arms[h.arm]}: ${what}</small><small>${t.simulated}</small>`;
  } else if (h.atom !== undefined) {
    const { atoms, bonds } = h.view.mol;
    const near = bonds.filter(b => b.a === h.atom || b.b === h.atom).map(b => atoms[b.a === h.atom ? b.b : b.a].el);
    body = `${t.elements[atoms[h.atom].el] || atoms[h.atom].el}<small>${t.bondedTo} ${near.join(', ')}</small><small>${t.pulse}</small>`;
  } else body = `${t.chain} ${h.view.chains[h.chain]}<small>${t.open}</small>`;
  if (tip.dataset.body !== body) { tip.innerHTML = body; tip.dataset.body = body; }
  tip.style.transform = `translate(${Math.min(at.x + 18, innerWidth - 220)}px, ${at.y + 18}px)`;
}

try {
  world = createWorld($('#world'), { onScale: scale, onHover: hover, onLabels: labels, onStatus: (i, set) => { facts[i] = set ? set.facts ?? {} : null; ledger(i); if (i === 0) $('#loading').textContent = set ? '' : T().failed; if (i === 0 && set) $('#loading').removeAttribute('data-t'); } });
  run();
} catch {
  document.body.classList.add('flat');
}

const lenis = new Lenis({ lerp: reduced ? 1 : 0.09, anchors: true });
lenis.on('scroll', ScrollTrigger.update);
const journey = $('#journey'), lab = $('#lab');
const sections = $$('.chapter');
let last = performance.now();
function tick() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const y = scrollY, h = innerHeight;
  let s = -1;
  sections.forEach((el, i) => { const u = (y + h * 0.5 - el.offsetTop) / el.offsetHeight; if (u > 0) s = i + Math.min(u, 1); });
  const pos = y + h * 0.5 < journey.offsetTop ? 0.5 - (1 - y / Math.max(1, journey.offsetTop - h * 0.5)) * 0.04 : s;
  const inLab = gsap.utils.clamp(0, 1, (y + h - lab.offsetTop) / (h * 0.7));
  const past = y > lab.offsetTop + lab.offsetHeight - h * 0.4;
  document.body.classList.toggle('reading', past);
  document.body.classList.toggle('inlab', inLab > 0.9 && !past);
  document.body.classList.toggle('deep', y > journey.offsetTop - h * 0.5 && !past && inLab < 0.3);
  const current = Math.floor(s);
  $$('#ladder li').forEach((li, i) => li.classList.toggle('on', i === current));
  sections.forEach(el => {
    const u = (y + h * 0.5 - el.offsetTop) / el.offsetHeight;
    if (u < -0.5 || u > 1.5) return;
    const e = reduced ? '1' : gsap.utils.clamp(0, 1, Math.min((u - 0.02) / 0.2, (0.98 - u) / 0.16)).toFixed(3);
    if (el.dataset.e !== e) { el.dataset.e = e; el.style.setProperty('--e', e); }
  });
  const here = sections[current];
  if (here) {
    const name = short(here.id);
    if (ghost.textContent !== name) ghost.textContent = name;
    const u = s - current, dir = current % 2 ? -1 : 1;
    ghost.style.transform = `translate3d(calc(-50% + ${(reduced ? 0 : (0.5 - u) * 36 * dir).toFixed(2)}vw), 0, 0)`;
  }
  pointer.at.x += (pointer.x - pointer.at.x) * 0.2;
  pointer.at.y += (pointer.y - pointer.at.y) * 0.2;
  cursor.style.transform = `translate(${pointer.at.x}px, ${pointer.at.y}px)`;
  if (world && !past && !document.hidden) world.frame(pos, inLab, now / 1000, dt);
  else { labels([]); tip.hidden = true; }
}
gsap.ticker.add(time => { lenis.raf(time * 1000); tick(); });
gsap.ticker.lagSmoothing(0);

document.fonts.ready.then(() => {
  if (reduced) return;
  const split = SplitText.create('#hero h1', { type: 'words', mask: 'words', aria: 'auto' });
  gsap.from(split.words, { yPercent: 110, duration: 1.2, stagger: 0.09, ease: 'expo.out' });
  gsap.from('#hero .after', { y: 18, autoAlpha: 0, duration: 0.9, delay: 0.4, ease: 'expo.out' });
  $$('.draw').forEach(p => {
    const len = p.getTotalLength();
    gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: p.closest('figure'), start: 'top 85%', end: 'top 35%', scrub: true } });
  });
  ScrollTrigger.refresh();
});
$('#meet').addEventListener('click', e => {
  const b = e.target.closest('[data-s]');
  if (b) window.__go('meet', 0.3 + [0.1, 0.28, 0.52, 0.97][+b.dataset.s] * 0.6);
});
window.__go = (id, t = 0.5) => { const el = document.getElementById(id); lenis.scrollTo(el.offsetTop + el.offsetHeight * t - innerHeight * 0.5, { immediate: true, force: true }); };

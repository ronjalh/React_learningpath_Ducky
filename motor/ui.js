// Små hjelpere som alle skjermer og oppgavetyper bruker.
import { LUCIDE } from './lucide.js';

export const D = { ikoner: {}, ducky: {}, bel: {}, dagsmal: {}, butikk: {}, temaer: [], tema: {}, events: [] };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

export function ic(navn, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUCIDE[navn] || ''}</svg>`;
}

// Ikon fra ikoner.json: egentegnet bilde hvis det finnes, ellers emoji.
export function ikon(nokkel, { bilde = true, cls = '' } = {}) {
  const i = D.ikoner[nokkel];
  if (!i) return `<span class="emo ${cls}" aria-hidden="true">•</span>`;
  if (bilde && i.bilde) return `<img class="ikimg ${cls}" src="${esc(i.bilde)}" alt="" aria-hidden="true">`;
  return `<span class="emo ${cls}" aria-hidden="true">${esc(i.emoji)}</span>`;
}
export const emoji = n => D.ikoner[n]?.emoji || '';

export function tilfeldig(liste) { return liste[Math.floor(Math.random() * liste.length)]; }
export function stokk(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Ducky sier noe. Innimellom (styrt av ducky.json) får replikken ett farget hjerte til slutt.
export function replikk(type, vars = {}) {
  const l = D.ducky.replikker?.[type];
  if (!l?.length) return '';
  let t = tilfeldig(l).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const h = D.ducky.hjerter;
  if (h && h.gjelder?.includes(type) && Math.random() < (h.sjanse ?? 0)) t += ' ' + tilfeldig(h.sett);
  return t;
}

// Dato som YYYY-MM-DD i lokal tid.
export function dato(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function plussDager(ds, n) { const [y, m, d] = ds.split('-').map(Number); return dato(new Date(y, m - 1, d + n)); }
export function dagerMellom(a, b) { const f = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); }
export function finDato(ds) { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }); }

let toastTid;
export function toast(tekst) {
  const t = $('#toast'); t.textContent = tekst; t.classList.add('vis');
  clearTimeout(toastTid); toastTid = setTimeout(() => t.classList.remove('vis'), 2600);
}

// Enkel modal nederfra. innhold = HTML (allerede escapet). Returnerer elementet.
let forrigeFokus = null;
export function modal(tittel, innhold, { lukk = true } = {}) {
  const m = $('#modal');
  forrigeFokus = document.activeElement;
  m.innerHTML = `<div class="modal-in" role="dialog" aria-modal="true" aria-labelledby="modal-t">
    <div class="modal-hode"><h2 id="modal-t">${tittel}</h2>${lukk ? `<button class="ikonknapp" data-lukk aria-label="Lukk">${ic('x')}</button>` : ''}</div>
    <div class="modal-kropp" style="display:grid;gap:14px">${innhold}</div></div>`;
  m.hidden = false;
  m.onclick = e => { if (e.target === m || e.target.closest('[data-lukk]')) lukkModal(); };
  setTimeout(() => ($('[data-fokus]', m) || $('button', m))?.focus(), 30);
  return m;
}
export function lukkModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; forrigeFokus?.focus?.(); }
export const modalApen = () => !$('#modal').hidden;

// Små lyder (kan skrus av i Profil).
let ac;
export function lyd(type, paa) {
  if (!paa) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const toner = { riktig: [660, 880], feil: [300, 240], kiste: [523, 659, 784, 1046], klikk: [520] }[type] || [440];
    toner.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.start(t); o.stop(t + 0.2);
    });
  } catch { /* lyd er bare pynt */ }
}

export async function kopier(tekst) {
  try { await navigator.clipboard.writeText(tekst); toast('Kopiert ✓'); }
  catch { toast('Kunne ikke kopiere. Marker teksten og kopier selv.'); }
}

// Svg-maler (badges og stempler) hentes én gang og fylles med ikon og tekst.
const maler = {};
export async function mal(sti) {
  if (!maler[sti]) maler[sti] = fetch(sti).then(r => r.text()).then(s => s.replace(/<metadata[\s\S]*?<\/metadata>/g, '').replace(/<\?xml[^>]*>/, '')).catch(() => '');
  return maler[sti];
}
export async function fylltMal(sti, { emoji: e = '', tittel = null, under = null } = {}) {
  let s = await mal(sti);
  s = s.replace(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>ikon<\/text>/, (_, x, y) => `<text x="${x}" y="${+y + 8}" font-size="44" text-anchor="middle">${esc(e)}</text>`);
  if (tittel != null) s = s.replace(/(<text x="90" y="160"[^>]*>)[^<]*(<\/text>)/, `$1${esc(tittel)}$2`);
  if (under != null) s = s.replace(/(<text x="90" y="160"[^>]*>[^<]*<\/text>)/, `$1<text x="90" y="178" font-size="11" text-anchor="middle" fill="#C24C80" font-family="Nunito, system-ui, sans-serif" font-weight="700">${esc(under)}</text>`);
  return s;
}

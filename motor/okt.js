// Økt-flyten: teorikort → oppgaver én om gangen → sammendrag. Fokusmodus uten faner.
import { D, esc, ic, $, $$, stokk, replikk, lyd, kopier, modal, lukkModal, modalApen, toast } from './ui.js';
import { kodeblokk, inlineKode } from './kode.js';
import { TYPER } from '../oppgavetyper/index.js';
import { registrerOkt, forfalte, ukasHoydepunkt, mestring } from './belonning.js';

// ---------- sette sammen økter ----------
const alleOppg = () => Object.values(D.tema).flatMap(t => t.oppgaver.map(o => ({ ...o, temaId: t.id })));
const svakhet = (S, o) => { const s = S.oppg[o.id]; return s ? (s.f + 1) / (s.r + 1) : 1.5; };

export function lagLeksjonsOkt(S, tema, l) {
  // Teori-node: bare teorikortene, ingen oppgaver.
  if (l.type === 'teori') return { type: 'teori', tittel: l.tittel, leksjon: l, temaId: tema.id, kort: l.kort, oppg: [] };
  if (l.type === 'temaprove') {
    const valgt = stokk(tema.oppgaver).sort((a, b) => svakhet(S, b) - svakhet(S, a)).slice(0, l.antall || 10);
    return { type: 'temaprove', tittel: l.tittel, leksjon: l, temaId: tema.id, kort: [], oppg: stokk(valgt).map(o => ({ o })) };
  }
  const egne = stokk(tema.oppgaver.filter(o => l.oppgaver.includes(o.id))).slice(0, 10);
  const due = new Set(forfalte(S));
  const rep = stokk(alleOppg().filter(o => !l.kort.includes(o.kort) && S.kort[o.kort]?.boks > 0))
    .sort((a, b) => (due.has(b.kort) - due.has(a.kort))).slice(0, Math.max(1, Math.round(egne.length * 0.2)));
  const kø = egne.map(o => ({ o }));
  for (const o of rep) kø.splice(2 + Math.floor(Math.random() * (kø.length - 1)), 0, { o, rep: true });
  // Teorien har egen node foran leksjonen. Leksjonen går rett på oppgavene (teorikortet ligger bak «Se teorikortet»).
  return { type: 'leksjon', tittel: l.tittel, leksjon: l, temaId: tema.id, kort: [], oppg: kø };
}
export function lagRepetisjon(S) {
  const due = forfalte(S);
  let utvalg = due.length ? alleOppg().filter(o => due.includes(o.kort)) : alleOppg().filter(o => S.oppg[o.id]);
  utvalg = stokk(utvalg).sort((a, b) => svakhet(S, b) - svakhet(S, a)).slice(0, 8);
  return { type: 'repetisjon', tittel: 'Repetisjon', kort: [], oppg: stokk(utvalg).map(o => ({ o, rep: true })) };
}
export function lagKortOkt(S, kortId) {
  const t = Object.values(D.tema).find(t => t.kort.some(k => k.id === kortId));
  const l = t.leksjoner.find(l => l.type === 'leksjon' && l.kort?.includes(kortId));
  const egne = t.oppgaver.filter(o => o.kort === kortId);
  const fyll = stokk(t.oppgaver.filter(o => l?.oppgaver.includes(o.id) && o.kort !== kortId)).slice(0, Math.max(0, 6 - egne.length));
  return { type: 'kort', tittel: 'Øv: ' + finnKort(kortId).tittel, temaId: t.id, kort: [kortId], oppg: stokk([...egne, ...fyll]).map(o => ({ o, rep: S.kort[o.kort]?.boks > 0 })) };
}
export function finnKort(id) { for (const t of Object.values(D.tema)) { const k = t.kort.find(k => k.id === id); if (k) return k; } return null; }

// ---------- teorikort ----------
export function teoriHTML(k) {
  return `<article class="teori" aria-labelledby="k-${esc(k.id)}">
    <h2 id="k-${esc(k.id)}">${esc(k.tittel)}</h2>
    <div class="metafor"><span class="stor-emo" aria-hidden="true">${esc(k.ikon || '💡')}</span><p>${inlineKode(k.metafor)}</p></div>
    ${kodeblokk(k.kode, { hl: k.hl })}
    <p>${inlineKode(k.regel)}</p>
    <div class="huske"><span aria-hidden="true">🧠</span><span>Huskeregel: ${esc(k.huskeregel)}</span></div>
  </article>`;
}

// ---------- selve økta ----------
let A, O, fase, ki, oi, modul, sjekket, svar, rad, maksRad, hintBrukt, forklar, tastLytter;

export function startOkt(app, okt) {
  A = app; O = okt;
  if (!O.oppg.length && !O.kort.length) { toast('Ingen oppgaver her ennå.'); return; }
  fase = O.kort.length ? 'teori' : 'oppg'; ki = 0; oi = 0; svar = []; rad = 0; maksRad = 0; hintBrukt = false; forklar = 0;
  const el = $('#okt'); el.hidden = false; document.body.style.overflow = 'hidden';
  tastLytter = e => tast(e); document.addEventListener('keydown', tastLytter);
  tegn();
}
function lukk() {
  const el = $('#okt'); el.hidden = true; el.innerHTML = ''; document.body.style.overflow = '';
  document.removeEventListener('keydown', tastLytter);
  A.tegn();
  if (fase === 'slutt' && resultat?.nyttTema) { const t = resultat.nyttTema; resultat = null; setTimeout(() => A.temaFerdig(t), 250); }
}
function totalt() { return O.kort.length + O.oppg.length; }
function gjort() { return (fase === 'teori' ? ki : O.kort.length) + (fase === 'teori' ? 0 : oi + (sjekket ? 1 : 0)); }

function ramme(innhold, bunn) {
  const pst = Math.round(100 * Math.min(1, gjort() / Math.max(1, totalt())));
  $('#okt').innerHTML = `<div class="okt-in">
    <div class="okt-topp">
      <button class="ikonknapp" id="avslutt" aria-label="Avslutt økta">${ic('x')}</button>
      <div class="fremdrift" role="progressbar" aria-label="Fremgang i økta" aria-valuenow="${pst}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pst}%"></i></div>
      <button class="ikonknapp" id="rapport" aria-label="Rapporter feil i denne oppgaven">${ic('flag')}</button>
    </div>
    <div class="okt-kropp" id="okt-kropp">${innhold}</div>
    <div class="okt-bunn">${bunn}</div></div>`;
  $('#avslutt').onclick = avsluttSpor;
  $('#rapport').onclick = () => A.rapporterModal(fase === 'teori' ? { kort: O.kort[ki] } : fase === 'oppg' ? { oppgave: O.oppg[oi].o.id, kort: O.oppg[oi].o.kort } : { okt: O.tittel });
  $('#okt').scrollTop = 0;
}
function avsluttSpor() {
  if (fase === 'slutt') { lukk(); return; }
  modal('Avslutte økta?', `<p>Ducky blir ikke sur, men fremgangen i denne økta blir ikke lagret.</p>
    <button class="knapp stor turkis" data-lukk data-fokus>Fortsett økta</button>
    <button class="knapp stor flat" id="ja-avslutt">Avslutt</button>`);
  $('#ja-avslutt').onclick = () => { lukkModal(); lukk(); };
}

function tegn() {
  if (fase === 'teori') return tegnTeori();
  if (fase === 'oppg') return tegnOppg();
  return tegnSlutt();
}

function tegnTeori() {
  const k = finnKort(O.kort[ki]);
  const siste = ki === O.kort.length - 1;
  ramme(`<span class="merke">${ic('book-open')} Teorikort ${ki + 1} av ${O.kort.length}</span>${teoriHTML(k)}`,
    `<button class="knapp stor rosa" id="neste">${siste ? (O.oppg.length ? 'Jeg er klar, start øvingen' : 'Ferdig') : 'Neste kort'} ${ic('chevron-right')}</button>
     ${ki > 0 ? `<button class="knapp flat" id="forrige">${ic('arrow-left')} Forrige kort</button>` : ''}`);
  $('#neste').onclick = () => { ki++; if (ki >= O.kort.length) { if (O.oppg.length) fase = 'oppg'; else { fase = 'slutt'; ferdig(); } } tegn(); };
  if (ki > 0) $('#forrige').onclick = () => { ki--; tegn(); };
}

const api = {
  esc, ic, stokk, kodeblokk,
  inlineKode,
  endret: () => { const b = $('#sjekk'); if (b && modul) { b.disabled = !modul.harSvar(); if (modul.knapp) b.textContent = modul.knapp(); } }
};

function tegnOppg() {
  const { o, rep } = O.oppg[oi];
  const type = TYPER[o.type];
  sjekket = false;
  const kort = finnKort(o.kort);
  const ducky = o.type === 'forklar-ducky' ? 'forklar' : 'tenker';
  ramme(`<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="merke"><span aria-hidden="true">${type.ikon}</span> ${esc(type.navn)}</span>${rep ? `<span class="merke">${ic('rotate-ccw')} Repetisjon</span>` : ''}${O.oppg[oi].igjen ? `<span class="merke">${ic('undo-2')} Prøv igjen</span>` : ''}</div>
    ${o.type === 'forklar-ducky' ? `<div class="duckylinje">${A.duckyHTML(ducky)}<div class="prat">${esc(replikk('forklar') || o.sporsmal)}</div></div>` : ''}
    <h2 class="spm" id="spm">${inlineKode(o.sporsmal)}</h2>
    <div id="modul"></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap">
      <button class="lenke" id="se-kort">${ic('book-open')} Se teorikortet</button>
      <button class="lenke" id="hint">${ic('lightbulb')} Hint</button>
    </div>
    <div id="svar-omrade" aria-live="polite"></div>`,
    `<button class="knapp stor rosa" id="sjekk" disabled>${type.knappTekst?.[0] || 'Sjekk'}</button>`);
  modul = null; // ellers kan knappeteksten fra forrige oppgave (f.eks. «Ferdig å forklare») henge igjen
  modul = type.lag(o, api);
  $('#modul').appendChild(modul.el);
  api.endret();
  $('#se-kort').onclick = () => A.kortModal(o.kort, { utenOv: true });
  $('#hint').onclick = () => {
    hintBrukt = true;
    $('#svar-omrade').innerHTML = `<div class="duckylinje">${A.duckyHTML('hint')}<div class="prat">${esc(o.hint || ('Huskeregel: ' + kort.huskeregel))}</div></div>`;
  };
  $('#sjekk').onclick = sjekk;
}

function sjekk() {
  if (sjekket) return neste();
  if (!modul.harSvar()) return;
  const r = modul.sjekk();
  if (r.steg) { api.endret(); return; }
  sjekket = true;
  const { o, rep } = O.oppg[oi];
  svar.push({ id: o.id, kort: o.kort, riktig: r.riktig, rep: !!rep, type: o.type, a11y: !!o.a11y });
  if (o.type === 'forklar-ducky') forklar++;
  if (r.riktig) { rad++; maksRad = Math.max(maksRad, rad); } else rad = 0;
  if (!r.riktig && !O.oppg[oi].igjen) O.oppg.splice(Math.min(O.oppg.length, oi + 4), 0, { o, rep, igjen: true });
  lyd(r.riktig ? 'riktig' : 'feil', A.S.innst.lyd);
  const linje = r.riktig ? (rad >= 3 && rad % 3 === 0 ? replikk('rad', { n: rad }) : replikk('riktig')) : replikk('feil');
  const humor = r.riktig ? (rad >= 3 ? 'jubler' : 'glad') : 'lei-seg';
  $('#svar-omrade').innerHTML = `<div class="tilbakemelding ${r.riktig ? 'rett' : 'gal'}">
      <div class="hode"><span class="tegn" aria-hidden="true">${r.riktig ? '✓' : '✗'}</span>${r.riktig ? 'Riktig!' : 'Ikke helt'}</div>
      ${!r.riktig && r.fasit ? `<p><b>Riktig svar:</b> <code class="inkode">${esc(r.fasit)}</code></p>` : ''}
      ${r.egen ? `<p>${esc(r.egen)}</p>` : ''}
      <p>${inlineKode(o.forklaring || '')}</p>
      ${r.ekstra || ''}
      ${!r.riktig ? `<p class="liten">${ic('rotate-ccw')} Denne kommer tilbake om litt.</p>` : ''}
    </div>
    <div class="duckylinje">${A.duckyHTML(humor)}<div class="prat">${esc(linje)}</div></div>`;
  $('#hint').disabled = true;
  const b = $('#sjekk');
  b.textContent = 'Fortsett'; b.disabled = false;
  b.className = 'knapp stor ' + (r.riktig ? 'ok' : 'feilk');
  $('.fremdrift i').style.width = Math.round(100 * gjort() / totalt()) + '%';
  $('#svar-omrade').scrollIntoView({ behavior: A.S.innst.rolig ? 'auto' : 'smooth', block: 'nearest' });
  b.focus();
}
function neste() {
  oi++;
  if (oi >= O.oppg.length) { fase = 'slutt'; ferdig(); }
  tegn();
}

let resultat;
function ferdig() {
  const l = O.leksjon;
  resultat = registrerOkt(A.S, {
    type: O.type, leksjonId: l?.id, temaId: O.temaId, svar, hint: hintBrukt, forklar, maksRad,
    kortLest: O.kort, hoydepunkt: l?.hoydepunkt
  });
  A.lagre();
  lyd('kiste', A.S.innst.lyd);
}

function tegnSlutt() {
  const r = resultat, S = A.S;
  const satt = Object.entries(r.perKort).filter(([, l]) => l.every(Boolean)).map(([k]) => k);
  const mer = Object.entries(r.perKort).filter(([, l]) => !l.every(Boolean)).map(([k]) => k);
  const kortLi = (ids, cls) => ids.map(id => `<li class="${cls}"><span aria-hidden="true">${cls === 'rett' ? '✓' : '✗'}</span>${esc(finnKort(id)?.tittel)} <span style="margin-left:auto">${esc(D.ikoner[mestring(S, id)]?.emoji || '')}</span></li>`).join('');
  const neste = A.nesteLeksjon();
  const pp = ukasHoydepunkt(S, neste?.tittel);
  const vscode = O.leksjon?.vscode;
  ramme(`<div class="duckylinje" style="grid-template-columns:1fr 110px">${A.duckyHTML('jubler', 'Ducky jubler')}<div class="prat">${esc(replikk('okt-slutt'))}</div></div>
    <h1>${esc(O.tittel)} er ferdig!</h1>
    <div class="sum-tall">
      <div>+${r.xp}<small>${esc(D.ikoner.xp.emoji)} XP</small></div>
      ${O.type === 'teori' ? `<div>${O.kort.length}<small>teorikort lest</small></div>` : `<div>${r.riktige}/${r.antall}<small>riktige første gang</small></div>
      <div>${Math.round(100 * r.riktige / Math.max(1, r.antall))} %<small>treff</small></div>`}
    </div>
    ${r.nyeMal.length ? `<section class="boks" style="display:grid;gap:10px"><h3>${ic('gift')} ${r.nyeMal.length === 1 ? 'Et dagsmål er nådd!' : r.nyeMal.length + ' dagsmål er nådd!'}</h3>
      <div class="mal-rad">${r.nyeMal.map(m => `<button class="mal klar" data-kiste="${esc(m.id)}"><img src="${esc(D.bel.kister[m.kiste].lukket)}" alt=""><span>Åpne</span></button>`).join('')}</div></section>` : ''}
    ${r.kuler.length ? `<section class="boks" style="display:grid;gap:8px"><h3>+${r.kuler.length} ${r.kuler.length === 1 ? 'julekule' : 'julekuler'} på treet</h3><div class="kuler">${r.kuler.map(k => `<img src="${esc(k.bilde)}" alt="">`).join('')}</div></section>` : ''}
    ${r.premie ? `<section class="boks" style="text-align:center;display:grid;gap:8px;justify-items:center"><h3>⭐ Stjerna er på treet!</h3><img src="${esc(r.premie.stempel.bilde)}" alt="Stempel Jul 2026" style="width:120px"><p>Du fikk stempelet «${esc(r.premie.stempel.tittel)}» og en julegenser til Ducky!</p></section>` : ''}
    ${r.stempler.map(s => `<p class="boks">📮 Nytt stempel: <b>${esc(s.tittel)}</b></p>`).join('')}
    ${r.badges.map(b => `<p class="boks">${esc(D.ikoner[b.badge.ikon]?.emoji || '🏅')} ${esc(D.ikoner[b.badge.ikon]?.navn || '')}: nytt nivå, <b>${esc(D.bel.badgeNivaer[b.niva].navn)}</b>!</p>`).join('')}
    ${satt.length ? `<section style="display:grid;gap:6px"><h3>Dette satt</h3><ul class="liste">${kortLi(satt, 'rett')}</ul></section>` : ''}
    ${mer.length ? `<section style="display:grid;gap:6px"><h3>Øv mer på</h3><ul class="liste">${kortLi(mer, 'gal')}</ul><p class="liten">Disse kommer tilbake i repetisjon allerede i morgen.</p></section>` : ''}
    ${vscode ? `<section class="boks" style="display:grid;gap:8px;background:var(--aksent-s)"><h3>${ic('monitor-smartphone')} Gjør det i VS Code</h3><p>${inlineKode(vscode)}</p><button class="knapp flat" id="kopier-vs">${ic('copy')} Kopier oppgaven</button></section>` : ''}
    <section class="boks" style="display:grid;gap:8px"><h3>${ic('sparkles')} Ukas høydepunkt til PP</h3><p id="pp-tekst">${esc(pp)}</p><button class="knapp flat" id="kopier-pp">${ic('copy')} Kopier</button></section>`,
    `<button class="knapp stor rosa" id="ferdig">Ferdig ${ic('check')}</button>`);
  $('#ferdig').onclick = lukk;
  $('#kopier-pp').onclick = () => kopier(pp);
  if (vscode) $('#kopier-vs').onclick = () => kopier(vscode);
  $$('[data-kiste]').forEach(b => b.onclick = () => A.kisteModal(b.dataset.kiste, () => { b.classList.remove('klar'); b.classList.add('hentet'); b.querySelector('span').textContent = 'Åpnet ✓'; b.disabled = true; b.querySelector('img').src = D.bel.kister[r.nyeMal.find(m => m.id === b.dataset.kiste).kiste].apen; }));
}

function tast(e) {
  if (modalApen() || $('#okt').hidden) return;
  const iTekst = e.target.matches('textarea, input');
  if (e.key === 'Enter' && (!iTekst || e.ctrlKey || e.metaKey)) {
    if (e.target.closest('button') && !e.target.matches('#sjekk, #neste, #ferdig')) return; // la vanlige knapper virke
    const b = $('#sjekk') || $('#neste');
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
    return;
  }
  if (!iTekst && /^[1-9]$/.test(e.key) && fase === 'oppg' && !sjekket && modul?.tast) { e.preventDefault(); modul.tast(e.key); }
}

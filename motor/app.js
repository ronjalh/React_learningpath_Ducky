// Motoren: laster datafilene, holder tilstanden, tegner topp, faner og felles vinduer.
import { D, esc, ic, ikon, $, $$, toast, modal, lukkModal, replikk, lyd, dato } from './ui.js';
import * as lagring from './lagring.js';
import { apneKiste, etterKiste, brukPuteVedBehov, streak, aktiveEvents } from './belonning.js';
import { startOkt, finnKort, teoriHTML, lagKortOkt } from './okt.js';
import * as skjerm from './skjermer/index.js';

const hent = sti => fetch(sti).then(r => { if (!r.ok) throw new Error(sti); return r.json(); });

export const A = {
  S: null,
  lagre() { lagring.lagre(A.S); tegnTopp(); },
  tegn() { tegnTopp(); rute(); },
  startOkt: okt => startOkt(A, okt),
  nesteLeksjon, temaFerdig: id => skjerm.temaFerdig(A, id),
  kisteModal, kortModal, rapporterModal, duckyHTML, settModus
};

async function last() {
  const [ikoner, ducky, bel, dagsmal, butikk, idx, evIdx] = await Promise.all(['ikoner.json', 'ducky.json', 'belonninger.json', 'dagsmal.json', 'butikk.json', 'leksjoner/index.json', 'events/index.json'].map(hent));
  Object.assign(D, { ikoner, ducky, bel, dagsmal, butikk, temaer: idx.temaer });
  const temaer = await Promise.all(idx.temaer.filter(t => t.fil).map(t => hent('leksjoner/' + t.fil)));
  for (const t of temaer) D.tema[t.id] = t;
  D.events = await Promise.all(evIdx.events.map(f => hent('events/' + f)));
}

function settModus() {
  const r = document.documentElement, m = A.S.innst.modus;
  r.classList.toggle('lys', m === 'lys'); r.classList.toggle('mork', m === 'mork');
  r.classList.toggle('rolig', !!A.S.innst.rolig);
}

// ---------- Ducky ----------
// Ducky tegnes i lag: grunnbilde (humør eller vekst) + antrekket oppå (samme viewBox).
function duckyHTML(humor = 'glad', alt = 'Ducky', pa = A.S.pa, forhand = false) {
  const S = A.S, vekst = forhand ? null : [...D.ducky.vekst].reverse().find(v => S.xp >= v.fraXp);
  let base = D.ducky.humor[humor] || D.ducky.humor.glad;
  if (vekst?.bilde && (vekst.id === 'andunge' || humor === 'glad')) base = vekst.bilde;
  const v = pa && vekst?.id !== 'andunge' && D.ducky.antrekkPa.includes(humor) ? D.butikk.varer.find(x => x.id === pa) : null;
  // Noen uttrykk kolliderer med antrekk (f.eks. snakkeboblen i «forklar»): bruk da den vanlige Ducky.
  const erstatt = v && D.ducky.medAntrekk?.[humor];
  if (erstatt) base = (vekst?.bilde && erstatt === 'glad') ? vekst.bilde : (D.ducky.humor[erstatt] || base);
  return `<span class="ducky lag" role="img" aria-label="${esc(alt + (v ? ' med ' + v.navn.toLowerCase() : ''))}"><img src="${esc(base)}" alt="">${v?.bilde ? `<img src="${esc(v.bilde)}" alt="">` : ''}</span>`;
}

// ---------- sti ----------
function nesteLeksjon() { return skjerm.nesteITema(A.S, skjerm.valgtTema(A.S).id) || skjerm.alleLeksjoner().find(l => !A.S.leksjoner[l.id]?.ferdig) || null; }

// ---------- topp og faner ----------
const FANER = [['hjem', 'house', 'Hjem'], ['kodeboka', 'book-open', 'Kodeboka'], ['premier', 'gift', 'Premier'], ['profil', 'user', 'Profil']];
const UNDER = { jul: 'premier', butikk: 'premier', samling: 'premier' }; // undersider og fanen de hører til
let fraFane = null; // fanen du kom fra til en underside (juletreet kan åpnes fra Hjem og Premier)
function tegnTopp() {
  const S = A.S, h = (location.hash.slice(1) || 'hjem');
  const tilbake = !FANER.some(f => f[0] === h), forelder = UNDER[h] || 'hjem';
  const ev = aktiveEvents()[0];
  $('#topp').innerHTML = `${tilbake ? `<button class="ikonknapp" id="tilbake" aria-label="Tilbake">${ic('arrow-left')}</button>` : ''}
    <span class="chip" title="Streak"><span aria-hidden="true">${esc(D.ikoner.streak.emoji)}</span>${streak(S)}<span class="skjult"> dager på rad</span></span>
    <span class="chip" title="XP"><span aria-hidden="true">${esc(D.ikoner.xp.emoji)}</span>${S.xp}<span class="skjult"> XP</span></span>
    <span class="chip" title="Brødsmuler">${ikon('brodsmuler')}${S.smuler}<span class="skjult"> brødsmuler</span></span>
    <span class="fyll"></span>
    ${ev && h !== 'jul' ? `<a class="ikonknapp treknapp" href="#jul" aria-label="Julekalenderen${skjerm.julPrikk(S, ev) ? ', dagens luke venter' : ''}">${skjerm.julIkon(S, ev, 32)}${skjerm.julPrikk(S, ev) ? '<i aria-hidden="true"></i>' : ''}</a>` : ''}
`;
  $('#tilbake')?.addEventListener('click', () => { if (fraFane) history.back(); else location.hash = '#' + forelder; });
  $('#faner').innerHTML = FANER.map(([id, ik, navn]) => `<a href="#${id}" ${h === id || (tilbake && id === (fraFane || forelder)) ? 'aria-current="page"' : ''}>${ic(ik)}<span>${navn}</span></a>`).join('');
}

function rute() {
  const h = location.hash.slice(1) || 'hjem';
  const f = { hjem: skjerm.hjem, kodeboka: skjerm.kodeboka, premier: skjerm.premier, butikk: skjerm.butikk, samling: skjerm.samling, profil: skjerm.profil, jul: skjerm.jul }[h] || skjerm.hjem;
  f(A, $('#main'));
}

// ---------- felles vinduer ----------
function kisteModal(malId, etter) {
  const mal = skjerm.dagsmalFor(A).find(x => x.id === malId);
  if (!mal) return;
  const k = D.bel.kister[mal.kiste];
  modal(esc(k.navn), `<div class="kiste-vis"><img id="kiste-bilde" src="${esc(k.lukket)}" alt="${esc(k.navn)}, lukket"><p>${esc(mal.tekst)} ✓</p>
    <div id="kiste-res" aria-live="polite"></div></div>
    <button class="knapp stor gul" id="apne" data-fokus>${ic('gift')} Åpne kista</button>`);
  $('#apne').onclick = () => {
    const r = apneKiste(A.S, malId);
    if (!r) { lukkModal(); return; }
    const img = $('#kiste-bilde'); img.src = k.apen; img.alt = k.navn + ', åpen'; img.classList.add('hopp');
    lyd('kiste', A.S.innst.lyd);
    $('#kiste-res').innerHTML = `<p style="font-size:22px;font-weight:900">+${r.smuler} ${ikon('brodsmuler')}${r.xp ? `  +${r.xp} ${esc(D.ikoner.xp.emoji)}` : ''}</p>`;
    const ny = etterKiste(A.S);
    A.lagre();
    const b = $('#apne'); b.textContent = 'Kvakk, takk!'; b.onclick = () => { lukkModal(); etter?.(); rute(); };
    ny.stempler.forEach(s => toast('📮 Nytt stempel: ' + s.tittel));
  };
}

function kortModal(kortId, { utenOv = false } = {}) {
  const k = finnKort(kortId), S = A.S;
  const bm = !!S.bokmerker[kortId];
  modal('Teorikort', `${teoriHTML(k)}
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${utenOv ? '' : `<button class="knapp rosa" id="ov-kort" style="flex:1">${ic('play')} Øv på dette</button>`}
      <button class="knapp flat" id="bokmerke" aria-pressed="${bm}">${ic('bookmark')} ${bm ? 'Bokmerket' : 'Bokmerk'}</button>
      <button class="knapp flat" id="rapp-kort">${ic('flag')} Rapporter feil</button>
    </div>`);
  if (!utenOv) $('#ov-kort').onclick = () => { lukkModal(); A.startOkt(lagKortOkt(S, kortId)); };
  $('#bokmerke').onclick = () => { if (S.bokmerker[kortId]) delete S.bokmerker[kortId]; else S.bokmerker[kortId] = dato(); A.lagre(); lukkModal(); kortModal(kortId, { utenOv }); if (!utenOv) rute(); };
  $('#rapp-kort').onclick = () => rapporterModal({ kort: kortId });
}

function rapporterModal(info) {
  const typer = ['Feil fasit', 'Uklar tekst', 'Skrivefeil', 'Noe virker ikke', 'Annet'];
  let valgt = typer[0];
  modal('🚩 Rapporter feil', `<p>${window.claude?.use ? 'Takk! Rapporten lagres, og Claude kan lese den når du ber om det.' : 'Takk! Rapporten lagres i nettleseren din på denne enheten.'}</p>
    <div class="chipvalg" role="group" aria-label="Hva er galt?">${typer.map((t, i) => `<button aria-pressed="${i === 0}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <label for="rapp-tekst" class="liten">Fortell gjerne litt mer (valgfritt)</label>
    <textarea id="rapp-tekst" style="min-height:100px"></textarea>
    <button class="knapp stor rosa" id="send-rapp" data-fokus>Send rapport</button>`);
  $$('.chipvalg button').forEach(b => b.onclick = () => { valgt = b.dataset.t; $$('.chipvalg button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#send-rapp').onclick = async () => {
    $('#send-rapp').disabled = true;
    const ok = await lagring.rapporter({ ...info, kategori: valgt, tekst: $('#rapp-tekst').value.slice(0, 2000) });
    lukkModal(); toast(ok ? 'Takk! Rapporten er lagret 🚩' : 'Lagret på denne enheten 🚩');
  };
}

// ---------- start ----------
(async () => {
  try { await last(); }
  catch (e) { $('#main').innerHTML = `<div class="side"><p class="boks">Ducky fant ikke alle filene (${esc(e.message)}). Prøv å laste siden på nytt.</p></div>`; return; }
  A.S = lagring.start(nyS => { A.S = nyS; settModus(); A.tegn(); toast('Fremgangen din er hentet ✓'); });
  settModus();
  if (brukPuteVedBehov(A.S)) { A.lagre(); setTimeout(() => toast('🛟 En streak-pute reddet streaken din i går!'), 800); }
  let forrige = location.hash.slice(1) || 'hjem';
  window.addEventListener('hashchange', () => {
    const ny = location.hash.slice(1) || 'hjem';
    fraFane = UNDER[ny] && FANER.some(f => f[0] === forrige) ? forrige : (UNDER[ny] ? fraFane : null);
    forrige = ny; A.tegn(); $('#main').focus({ preventScroll: true }); window.scrollTo(0, 0); });
  A.tegn();
})();

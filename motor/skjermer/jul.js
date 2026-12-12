// Julekalenderen (samle-event): treet, kulene og lukene.
import { D, esc, ikon, $$, toast, modal, replikk, dato, lyd } from '../ui.js';
import { aktiveEvents, evTilstand, giKule, sjekkPremie, dag } from '../belonning.js';
import { inlineKode } from '../kode.js';

export function julIkon(S, ev, str = 30) {
  const n = evTilstand(S, ev).kuler.length, tre = [...ev.tre].reverse().find(t => n >= t.fra);
  return `<img src="${esc(tre.bilde)}" alt="" style="width:${str}px;height:${str}px">`;
}
// Prikken på juletre-knappen: dagens luke venter, og kalenderen er ikke åpnet i dag.
export function julPrikk(S, ev) { const i = dato(), st = evTilstand(S, ev); return i >= ev.fra && i <= ev.til && !st.luker[+i.slice(8)] && st.sett !== i; }

export function jul(A, el) {
  const S = A.S, ev = aktiveEvents()[0];
  if (!ev) { el.innerHTML = `<div class="side"><p class="boks">Ingen event akkurat nå.</p></div>`; return; }
  const st = evTilstand(S, ev), n = st.kuler.length, i = dato(), idag = i.slice(0, 7) === ev.fra.slice(0, 7) ? +i.slice(8) : 99;
  const tre = [...ev.tre].reverse().find(t => n >= t.fra);
  const d = dag(S), kanTaIgjen = d.okter > (d.taIgjen || 0);
  const luker = ev.luker.map(l => {
    const åpnet = st.luker[l.dag];
    const tilstand = åpnet ? 'apen' : l.dag === idag ? 'idag' : l.dag < idag ? 'taigjen' : 'kommer';
    const ikonSti = åpnet ? D.ikoner[l.type]?.bilde : null;
    return `<button class="luke ${tilstand}" data-dag="${l.dag}" aria-label="Luke ${l.dag}${åpnet ? ', åpnet' : tilstand === 'idag' ? ', dagens luke' : tilstand === 'taigjen' ? ', kan tas igjen' : ', ikke klar ennå'}" ${tilstand === 'kommer' ? 'disabled' : ''}>
      ${ikonSti ? `<img src="${esc(ikonSti)}" alt=""><small>${l.dag}</small>` : l.dag}${tilstand === 'taigjen' ? '<small>ta igjen</small>' : ''}</button>`;
  }).join('');
  if (st.sett !== i) { st.sett = i; A.lagre(); } // kalenderen er sett i dag: prikken på treet forsvinner
  const bak = ev.luker.filter(l => l.dag < idag && !st.luker[l.dag]).length;
  el.innerHTML = `<div class="side">
    <h1>${esc(ev.navn)}</h1>
    <section class="tre-vis"><img src="${esc(tre.bilde)}" alt="Juletre med ${n} kuler${tre.stjerne ? ' og stjerne på toppen' : ''}">
      <p style="font-weight:900;font-size:18px">${n} ${n === 1 ? 'kule' : 'kuler'} · ${n >= ev.stjerneVed ? '⭐ Stjerna er på plass!' : `${ev.stjerneVed - n} til stjerna`}</p>
      <div class="kuler">${st.kuler.slice(-24).map(k => `<img src="${esc(k.bilde)}" alt="">`).join('')}</div></section>
    ${bak ? `<div class="duckylinje">${A.duckyHTML('glad')}<p class="prat">${esc(replikk('bak-skjema'))}</p></div>` : ''}
    <section style="display:grid;gap:10px"><h2>Lukene</h2>
      ${bak ? `<p class="liten">${kanTaIgjen ? 'Du kan ta igjen én glemt luke for hver økt du gjør i dag.' : 'Gjør en økt, så kan du ta igjen en glemt luke.'}</p>` : ''}
      <div class="kalender">${luker}</div></section>
    <details class="boks"><summary style="font-weight:900;min-height:32px">Slik får du kuler</summary>
      <ul class="liten" style="margin:8px 0 0;padding-left:18px;display:grid;gap:4px">
        <li>Hvert dagsmål du når gir en kule (maks ${ev.regler.maksPerDag} om dagen).</li>
        <li>En økt uten hint gir en spesialkule.</li><li>Hver 3. dag på rad gir en streak-kule.</li>
        <li>Glemte luker kan tas igjen etter en økt, og gir en ta-igjen-kule.</li>
        <li>Ved ${ev.stjerneVed} kuler kommer stjerna, stempelet «${esc(ev.premie.stempel.tittel)}» og julegenseren. Du kan samle flere kuler etterpå.</li></ul></details>
  </div>`;
  $$('[data-dag]').forEach(b => b.onclick = () => apneLuke(A, ev, +b.dataset.dag, el));
}

function apneLuke(A, ev, dagNr, el) {
  const S = A.S, st = evTilstand(S, ev), l = ev.luker.find(x => x.dag === dagNr), i = dato(), idag = +i.slice(8);
  if (st.luker[dagNr]) return visLuke(A, ev, l, true);
  const d = dag(S);
  const taIgjen = dagNr < idag;
  if (taIgjen && d.okter <= (d.taIgjen || 0)) { toast('Gjør en økt først, så kan du ta igjen denne luka 💛'); return; }
  st.luker[dagNr] = i;
  if (taIgjen) { d.taIgjen = (d.taIgjen || 0) + 1; giKule(S, ev, 'taIgjen', i, { tellMaks: false }); }
  if (l.type === 'brodsmuler') S.smuler += l.antall;
  if (l.type === 'antrekk') { if (S.eid[l.vare]) S.smuler += 20; else S.eid[l.vare] = i; }
  const p = sjekkPremie(S, ev);
  lyd('kiste', S.innst.lyd); A.lagre();
  visLuke(A, ev, l, false, taIgjen, p);
  jul(A, el);
}
function visLuke(A, ev, l, igjen, taIgjen = false, premie = null) {
  const S = A.S, v = l.vare && D.butikk.varer.find(x => x.id === l.vare);
  const tekst = l.type === 'brodsmuler' ? `<p style="font-size:22px;font-weight:900">+${l.antall} ${ikon('brodsmuler')}</p><p>Litt ekstra valuta til butikken.</p>`
    : l.type === 'antrekk' ? `<span style="width:150px;justify-self:center">${A.duckyHTML('glad', 'Ducky', v.id, true)}</span><p><b>${esc(v.navn)}</b> til Ducky! Ta den på i Butikken.</p>`
    : `<p class="boks">${inlineKode(l.tekst)}</p>`;
  modal(`Luke ${l.dag}`, `<div style="display:grid;gap:10px;justify-items:center;text-align:center">
    <img src="${esc(D.ikoner[l.type]?.bilde || '')}" alt="" style="width:90px;height:90px">
    ${tekst}
    ${taIgjen ? `<p class="liten">Tatt igjen! Du fikk også en ta-igjen-kule på treet.</p>` : ''}
    ${premie ? `<p><b>⭐ Stjerna er på treet!</b> Du fikk stempelet «${esc(premie.stempel.tittel)}» og en julegenser.</p>` : ''}
  </div><button class="knapp stor rosa" data-lukk data-fokus>${igjen ? 'Lukk' : 'Juhu!'}</button>`);
}

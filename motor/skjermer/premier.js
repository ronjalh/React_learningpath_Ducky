// Premier: dagens mål med kister, og fliser til julekalender, butikk og samling.
import { D, esc, ikon, $$, toast, replikk, dato } from '../ui.js';
import { dagsmal, aktiveEvents, evTilstand } from '../belonning.js';
import { pris } from './felles.js';
import { julIkon } from './jul.js';

export function premier(A, el) {
  const S = A.S, mal = dagsmal(S), ev = aktiveEvents()[0];
  const nyeStempler = Object.keys(S.stempler).length;
  el.innerHTML = `<div class="side">
    <section class="hjem-topp">${A.duckyHTML('glad')}<p class="prat">${esc(replikk(mal[0].ferdig ? 'hjem-ferdig' : 'hjem-dag'))}</p></section>
    <section style="display:grid;gap:8px" aria-labelledby="mal-t">
      <div class="tittelrad"><h2 id="mal-t">Dagens mål</h2><span class="liten">${mal.filter(m => m.ferdig).length} av ${mal.length}</span></div>
      ${mal.map(m => malRad(m)).join('')}
    </section>
    <div class="fliser">
      ${ev ? `<a class="flis jul" href="#jul">${julIkon(S, ev, 64)}<b>Julekalender</b><span class="liten">${eventStatus(S, ev)}</span></a>` : ''}
      <a class="flis" href="#butikk"><span class="stor-emo" aria-hidden="true">🛍️</span><b>Butikk</b><span class="liten">${pris(S.smuler)}</span></a>
      <a class="flis" href="#samling"><span class="stor-emo" aria-hidden="true">🏅</span><b>Samlingen</b><span class="liten">${nyeStempler} ${nyeStempler === 1 ? 'stempel' : 'stempler'} og badges</span></a>
    </div>
  </div>`;
  $$('[data-mal]', el).forEach(b => b.onclick = () => {
    const m = mal.find(x => x.id === b.dataset.mal);
    if (m.ferdig && !m.hentet) A.kisteModal(m.id);
    else toast(m.hentet ? 'Kista er allerede åpnet ✓' : `${m.tekst}: ${m.verdi} av ${m.mal}`);
  });
}
function malRad(m) {
  const k = D.bel.kister[m.kiste];
  return `<button class="malrad ${m.ferdig && !m.hentet ? 'klar' : ''} ${m.hentet ? 'hentet' : ''} ${m.hoved ? 'hoved' : ''}" data-mal="${esc(m.id)}">
    <img src="${esc(m.hentet ? k.apen : k.lukket)}" alt="">
    <span style="display:grid;gap:4px"><b>${esc(m.tekst)} ${ikon(m.ikon, { bilde: false })}</b>
    ${m.hentet ? '<span class="liten">✓ Kista er åpnet</span>' : m.ferdig ? '<span class="liten"><b>Klar! Trykk for å åpne kista</b></span>' : `<span class="bar" aria-hidden="true"><i style="width:${Math.round(100 * m.verdi / m.mal)}%"></i></span><span class="liten">${m.verdi} av ${m.mal}</span>`}</span>
  </button>`;
}
function eventStatus(S, ev) {
  const st = evTilstand(S, ev), i = dato(), d = +i.slice(8);
  return `${i <= ev.til ? (st.luker[d] ? `Luke ${d} ✓` : `Luke ${d} venter!`) : 'Ferdig for i år'} · ${st.kuler.length}/${ev.stjerneVed} kuler`;
}

// Kodeboka: alle teorikortene, med søk og filter.
import { D, esc, ic, ikon, $, $$ } from '../ui.js';
import { forfalte, mestring } from '../belonning.js';
import { temaIkon } from './felles.js';

let filter = 'alle', sok = '';
const lukket = new Set(); // temaer som er lagt sammen
export function kodeboka(A, el) {
  const S = A.S, due = new Set(forfalte(S));
  el.innerHTML = `<div class="side">
    <h1>Kodeboka</h1>
    <p class="liten">Alle teorikortene dine. ${ikon('fro', { bilde: false })} ny · ${ikon('kvist', { bilde: false })} på vei · ${ikon('tre', { bilde: false })} mestret</p>
    <label class="skjult" for="sok">Søk i kodeboka</label>
    <input id="sok" class="sok" type="search" placeholder="Søk: children, standardverdi …" value="${esc(sok)}">
    <div class="faner-indre" role="group" aria-label="Filter">
      ${[['alle', 'Alle'], ['bokmerker', 'Bokmerker'], ['friske', 'Å friske opp']].map(([id, n]) => `<button data-f="${id}" aria-pressed="${filter === id}">${n}</button>`).join('')}
    </div>
    <div id="kortliste" style="display:grid;gap:14px"></div>
  </div>`;
  const tegnListe = () => {
    const q = sok.trim().toLowerCase();
    $('#kortliste').innerHTML = Object.values(D.tema).map(t => {
      const kort = t.kort.filter(k => (!q || (k.tittel + k.regel + k.huskeregel + k.kode + k.metafor).toLowerCase().includes(q))
        && (filter !== 'bokmerker' || S.bokmerker[k.id]) && (filter !== 'friske' || due.has(k.id)));
      if (!kort.length) return '';
      const apen = !lukket.has(t.id) || q, ti = D.temaer.find(x => x.id === t.id) || t;
      return `<section style="display:grid;gap:8px"><h2 style="font-size:18px"><button class="tema-bryter" data-tema="${esc(t.id)}" aria-expanded="${!!apen}">${temaIkon(ti)}<span>${esc(t.navn)}</span>${ic('chevron-right', apen ? 'ned' : '')}</button></h2>` + (apen ? kort.map(k => {
        const m = mestring(S, k.id);
        return `<button class="kortrad" data-kort="${esc(k.id)}"><span class="mestring" aria-label="${m ? esc(D.ikoner[m].navn) : 'ikke lest ennå'}">${m ? esc(D.ikoner[m].emoji) : '○'}</span>
          <span><b>${esc(k.tittel)}</b><br><span class="liten">${esc(k.huskeregel)}</span></span>
          <span>${S.bokmerker[k.id] ? ic('bookmark') : ''}${due.has(k.id) ? ic('rotate-ccw') : ''}</span></button>`;
      }).join('') : '') + '</section>';
    }).join('') || `<p class="boks">${filter === 'bokmerker' ? 'Ingen bokmerker ennå. Åpne et kort og trykk «Bokmerk».' : filter === 'friske' ? 'Ingen kort å friske opp akkurat nå. Godt jobba! 💚' : 'Fant ingenting. Prøv et annet ord.'}</p>`;
    $$('[data-kort]').forEach(b => b.onclick = () => A.kortModal(b.dataset.kort));
    $$('[data-tema]').forEach(b => b.onclick = () => { const id = b.dataset.tema; if (lukket.has(id)) lukket.delete(id); else lukket.add(id); tegnListe(); $(`[data-tema="${id}"]`)?.focus(); });
  };
  $('#sok').oninput = e => { sok = e.target.value; tegnListe(); };
  $$('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); tegnListe(); });
  tegnListe();
}

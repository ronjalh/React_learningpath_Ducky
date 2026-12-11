// Samlingen: badges og stempler.
import { D, esc, $, $$, modal, finDato, fylltMal } from '../ui.js';
import { badgeNiva, badgeTeller } from '../belonning.js';

export function samling(A, el) {
  el.innerHTML = `<div class="side"><h1>Samlingen</h1>
    <section style="display:grid;gap:10px"><h2>Badges</h2><p class="liten">Seks nivåer: tre, bronse, sølv, gull, diamant og krone. Trykk for å se hva som gjenstår.</p><div class="badges" id="badges"></div></section>
    <section style="display:grid;gap:10px"><h2>Stempler</h2><p class="liten">Engangsøyeblikk du aldri mister.</p><div class="stempler" id="stempler"></div></section></div>`;
  tegnBadges(A); tegnStempler(A);
}
async function tegnBadges(A) {
  const S = A.S, N = D.bel.badgeNivaer, boks = $('#badges'); if (!boks) return;
  const deler = await Promise.all(D.bel.badges.map(async b => {
    const n = badgeNiva(S, b), ramme = N[Math.max(0, n)].ramme;
    const svg = await fylltMal(ramme, { emoji: D.ikoner[b.ikon]?.emoji });
    return `<button class="badge ${n < 0 ? 'laast' : ''}" data-badge="${esc(b.id)}"><span class="bilde" aria-hidden="true">${svg}</span><span>${esc(D.ikoner[b.ikon]?.navn)}</span><span class="liten">${n < 0 ? 'Ikke låst opp' : esc(N[n].navn)}</span></button>`;
  }));
  boks.innerHTML = deler.join('');
  $$('[data-badge]').forEach(x => x.onclick = () => {
    const b = D.bel.badges.find(y => y.id === x.dataset.badge), n = badgeNiva(S, b), v = badgeTeller(S, b);
    modal(`${esc(D.ikoner[b.ikon]?.emoji)} ${esc(D.ikoner[b.ikon]?.navn)}`, `<p>${esc(b.tekst)}: <b>${v}</b></p>
      <ul class="liste">${N.map((niv, i) => `<li class="${i <= n ? 'rett' : ''}"><span aria-hidden="true">${i <= n ? '✓' : '○'}</span>${esc(niv.navn)}<span style="margin-left:auto">${b.grenser[i]}</span></li>`).join('')}</ul>`);
  });
}
async function tegnStempler(A) {
  const S = A.S, boks = $('#stempler'); if (!boks) return;
  const liste = [...D.bel.stempler.map(s => ({ ...s, ramme: D.bel.stempelrammer[s.ramme] })),
    ...D.events.map(e => ({ id: e.premie.stempel.id, bilde: e.premie.stempel.bilde, tittel: e.premie.stempel.tittel }))];
  const deler = await Promise.all(liste.map(async s => {
    const har = S.stempler[s.id];
    const innhold = s.bilde ? `<img src="${esc(s.bilde)}" alt="">` : await fylltMal(s.ramme, { emoji: D.ikoner[s.ikon]?.emoji, tittel: s.tittel, under: har ? finDato(har) : null });
    return `<div class="stempel ${har ? '' : 'laast'}" role="img" aria-label="${esc(s.tittel)}${har ? ', fått ' + esc(finDato(har)) : ', ikke fått ennå'}">${innhold}</div>`;
  }));
  boks.innerHTML = deler.join('');
}

// Butikk: kjøp og ta på antrekk og andre varer.
import { D, esc, ic, ikon, $$, toast, replikk, dato, lyd } from '../ui.js';
import { pris } from './felles.js';

let kat = 'antrekk';
export function butikk(A, el) {
  const S = A.S, B = D.butikk, k = B.kategorier.find(c => c.id === kat);
  el.innerHTML = `<div class="side">
    <section class="hjem-topp">${A.duckyHTML()}<p class="prat">${esc(replikk('butikk'))}</p></section>
    <div class="tittelrad"><h1>Butikk</h1><span class="chip" style="font-weight:900;font-size:18px">${pris(S.smuler)}</span></div>
    <div class="faner-indre" role="group" aria-label="Kategorier">${B.kategorier.map(c => `<button data-kat="${esc(c.id)}" aria-pressed="${c.id === kat}">${ikon(c.ikon, { bilde: false })} ${esc(c.navn)}</button>`).join('')}</div>
    ${k.notis ? `<p class="boks liten">${esc(k.notis)}</p>` : ''}
    <div class="rutenett">${B.varer.filter(v => v.kategori === kat).map(v => vareHTML(A, S, v)).join('')}</div>
  </div>`;
  $$('[data-kat]').forEach(b => b.onclick = () => { kat = b.dataset.kat; butikk(A, el); });
  $$('[data-kjop]').forEach(b => b.onclick = () => {
    const v = B.varer.find(x => x.id === b.dataset.kjop);
    if (S.smuler < v.pris) { toast(`Du trenger ${v.pris - S.smuler} brødsmuler til. Dagsmål gir kister!`); return; }
    S.smuler -= v.pris;
    if (v.forbruk) S.puter = (S.puter || 0) + 1; else S.eid[v.id] = dato();
    if (v.kategori === 'antrekk') S.pa = v.id;
    lyd('kiste', S.innst.lyd); A.lagre(); toast(`${v.navn} er din! ${v.kategori === 'antrekk' ? 'Ducky har den på seg nå.' : ''}`); butikk(A, el);
  });
  $$('[data-pa]').forEach(b => b.onclick = () => { S.pa = S.pa === b.dataset.pa ? null : b.dataset.pa; A.lagre(); butikk(A, el); });
}
function vareHTML(A, S, v) {
  const eid = !!S.eid[v.id], pa = S.pa === v.id;
  const bilde = v.bilde ? `<span class="forhand">${A.duckyHTML('glad', v.navn, v.id, true)}</span>` : `<span class="stor-emo" aria-hidden="true">${esc(D.ikoner[v.ikon]?.emoji || '🎁')}</span>`;
  let knapp;
  if (v.kategori === 'antrekk' && eid) knapp = `<button class="knapp flat" data-pa="${esc(v.id)}" aria-pressed="${pa}">${pa ? 'Ta av' : 'Ta på'}</button>`;
  else if (eid) knapp = `<span class="liten">✓ Eid${v.kategori === 'dekor' ? ', venter i dammen' : ''}</span>`;
  else if (v.kunEvent) knapp = `<span class="liten">${ic('lock')} Vinnes i julekalenderen</span>`;
  else knapp = `<button class="knapp flat" data-kjop="${esc(v.id)}">Kjøp · ${pris(v.pris)}</button>`;
  return `<div class="vare ${pa ? 'pa' : ''}">${bilde}<b>${esc(v.navn)}</b><span class="liten">${esc(v.tekst)}</span>${v.forbruk && S.puter ? `<span class="liten">Du har ${S.puter}</span>` : ''}${knapp}</div>`;
}

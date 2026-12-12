// Profil: Ducky-vekst, innstillinger og demo-verktøy.
import { D, esc, ic, $, toast, modal, lukkModal, dato } from '../ui.js';
import { streak, aktiveEvents, evTilstand, sjekkPremie } from '../belonning.js';
import * as lagring from '../lagring.js';

export function profil(A, el) {
  const S = A.S;
  // Demo-verktøy vises bare med ?demo=1 (eller #...demo) i adressen.
  const demo = /[?&]demo\b/.test(location.search) || /demo/.test(location.hash);
  const vekst = [...D.ducky.vekst].reverse().find(v => S.xp >= v.fraXp);
  const nesteV = D.ducky.vekst.find(v => v.fraXp > S.xp);
  el.innerHTML = `<div class="side">
    <section class="hjem-topp">${A.duckyHTML()}
      <div style="display:grid;gap:4px;padding-bottom:10px"><h1>${esc(vekst.navn)}</h1><p class="liten">${S.xp} XP${nesteV ? ` · ${nesteV.fraXp - S.xp} XP til ${esc(nesteV.navn)}` : ''}</p>
      <p class="liten">${esc(D.ikoner.streak.emoji)} ${streak(S)} ${streak(S) === 1 ? 'dag' : 'dager'} på rad · lengste ${Math.max(S.tellere.lengsteStreak || 0, streak(S))}</p></div></section>
    <a class="banner" href="#samling"><span class="stor-emo" style="font-size:36px" aria-hidden="true">🏅</span><span class="txt"><b>Samlingen</b><span class="liten">Badges og stempler</span></span>${ic('chevron-right')}</a>
    <section style="display:grid;gap:10px"><h2>Innstillinger</h2><div class="innst">
      <button class="bryter" id="i-modus"><span>${ic('sun')} Lys eller mørk</span><span class="verdi">${{ auto: 'Som telefonen', lys: 'Lys', mork: 'Mørk' }[S.innst.modus]}</span></button>
      <button class="bryter" id="i-lyd" aria-pressed="${S.innst.lyd}"><span>${ic(S.innst.lyd ? 'volume-2' : 'volume-x')} Lyd</span><span class="verdi">${S.innst.lyd ? 'På' : 'Av'}</span></button>
      <button class="bryter" id="i-rolig" aria-pressed="${S.innst.rolig}"><span>${ic('wand-sparkles')} Mindre bevegelse</span><span class="verdi">${S.innst.rolig ? 'På' : 'Av'}</span></button>
    </div></section>
    ${demo ? `    <details class="boks"><summary style="font-weight:900;min-height:32px">${ic('settings')} Demo-verktøy</summary>
      <div style="display:grid;gap:8px;margin-top:10px"><p class="liten">For å prøve belønningene raskt i demoen. Fjernes i den ekte appen.</p>
      <button class="knapp flat" id="d-smuler">+100 brødsmuler</button>
      <button class="knapp flat" id="d-kule">+1 julekule</button>
      <button class="knapp flat" id="d-xp">+150 XP (se Ducky vokse)</button>
      <button class="knapp flat" id="d-null">Nullstill all fremgang</button></div></details>` : ''}
    <details class="boks"><summary style="font-weight:900;min-height:32px">${ic('info')} Om appen</summary>
      <div style="display:grid;gap:8px;margin-top:10px" class="liten"><p>${window.claude?.use ? 'Fremgangen lagres i Claude-kontoen din og følger deg mellom mobil og PC. Rapporter (🚩) lagres slik at Claude kan lese dem.' : 'Fremgangen lagres i nettleseren på denne enheten. Bruker du en annen nettleser eller tømmer nettleserdata, starter du på nytt.'}</p>
      <p>Innholdet ligger i egne filer: leksjoner/, oppgavetyper/, belonninger.json, butikk.json, ducky.json, ikoner.json og events/.</p></div></details>
  </div>`;
  $('#i-modus').onclick = () => { const r = ['auto', 'lys', 'mork']; S.innst.modus = r[(r.indexOf(S.innst.modus) + 1) % 3]; A.settModus(); A.lagre(); profil(A, el); };
  $('#i-lyd').onclick = () => { S.innst.lyd = !S.innst.lyd; A.lagre(); profil(A, el); };
  $('#i-rolig').onclick = () => { S.innst.rolig = !S.innst.rolig; A.settModus(); A.lagre(); profil(A, el); };
  if (!demo) return;
  $('#d-smuler').onclick = () => { S.smuler += 100; A.lagre(); toast('+100 brødsmuler'); };
  $('#d-kule').onclick = () => {
    const ev = aktiveEvents()[0]; if (!ev) return toast('Ingen event nå');
    const st = evTilstand(S, ev); st.kuler.push({ type: 'vanlig', dato: dato(), bilde: ev.kuler.vanlig[st.kuler.length % ev.kuler.vanlig.length] });
    const p = sjekkPremie(S, ev); A.lagre(); toast(p ? '⭐ Stjerna er på treet!' : `${st.kuler.length} kuler på treet`);
  };
  $('#d-xp').onclick = () => { S.xp += 150; A.lagre(); profil(A, el); };
  $('#d-null').onclick = () => {
    modal('Nullstille alt?', `<p>All fremgang, kister, kjøp og stempler slettes. Dette kan ikke angres.</p>
      <button class="knapp stor flat" data-lukk data-fokus>Nei, behold</button><button class="knapp stor feilk" id="ja-null">Ja, nullstill</button>`);
    $('#ja-null').onclick = () => { const innst = S.innst; Object.assign(S, lagring.tomTilstand(), { innst }); A.lagre(); lukkModal(); location.hash = '#hjem'; A.tegn(); toast('Alt er nullstilt'); };
  };
}

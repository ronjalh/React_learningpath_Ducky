// Hjem: ukekartet med steiner, temavelgeren og popupen når et tema er bestått.
import { D, esc, ic, ikon, $, $$, modal, lukkModal, toast, lyd } from '../ui.js';
import { forfalte, apneStiKiste } from '../belonning.js';
import { lagLeksjonsOkt, lagRepetisjon } from '../okt.js';
import { alleLeksjoner, telleNoder, temaIkon, nodeIkon } from './felles.js';

export function valgtTema(S) {
  const med = D.temaer.filter(t => D.tema[t.id]);
  return med.find(t => t.id === S.valgtTema) || med.find(t => !S.temaFullfort[t.id]) || med[0];
}
export function nesteITema(S, temaId) {
  const t = D.tema[temaId]; if (!t) return null;
  const l = telleNoder(t).find(l => !S.leksjoner[l.id]?.ferdig);
  return l ? { ...l, tema: t } : null;
}

export function hjem(A, el) {
  const S = A.S, due = forfalte(S), vt = valgtTema(S), neste = nesteITema(S, vt.id);
  const tema = D.tema[vt.id], noder = telleNoder(tema), ferdige = noder.filter(l => S.leksjoner[l.id]?.ferdig).length;
  const fortsett = neste ? `Fortsett: ${neste.tittel}` : due.length ? 'Repeter kortene dine' : 'Øv mer: temaprøven';

  el.innerHTML = `<div class="side hjem-b">
    <button class="temaboks ${esc(vt.farge)}" id="velg-tema" aria-label="Bytt tema. Nå: uke ${vt.uke}, ${esc(tema.navn)}, ${ferdige} av ${noder.length} fullført">
      <span class="tema-ic" aria-hidden="true">${temaIkon(vt)}</span>
      <span style="flex:1;display:grid;gap:2px;text-align:start"><span class="liten">Uke ${vt.uke} · ${ferdige} av ${noder.length}</span><b style="font-size:19px">${esc(tema.navn)}${S.temaFullfort[vt.id] ? ' ✓' : ''}</b>
        <span class="bar" aria-hidden="true"><i style="width:${Math.round(100 * ferdige / noder.length)}%"></i></span></span>
      ${ic('chevron-right', 'ned')}
    </button>
    <div class="ukesti">${ukeSti(A, vt, neste, due)}</div>
  </div>
  <div class="fortsett-fast"><button class="knapp stor rosa" id="fortsett">${ic('play')} <span>${esc(fortsett)}</span></button></div>`;

  $('#fortsett').onclick = () => {
    if (neste) A.startOkt(lagLeksjonsOkt(S, neste.tema, neste));
    else if (due.length) A.startOkt(lagRepetisjon(S));
    else { const p = tema.leksjoner.find(l => l.type === 'temaprove'); A.startOkt(lagLeksjonsOkt(S, tema, p)); }
  };
  $('#velg-tema').onclick = () => temaVelger(A);
  $('#rep')?.addEventListener('click', () => A.startOkt(lagRepetisjon(S)));
  $$('[data-leksjon]', el).forEach(b => b.onclick = () => {
    const l = alleLeksjoner().find(x => x.id === b.dataset.leksjon);
    if (b.dataset.tidlig && neste) {
      modal('Hoppe frem?', `<p>Ducky anbefaler å ta «${esc(neste.tittel)}» først, men du bestemmer!</p>
        <button class="knapp stor rosa" id="ta-neste" data-fokus>Ta «${esc(neste.tittel)}»</button>
        <button class="knapp stor flat" id="hopp">Hopp frem til «${esc(l.tittel)}»</button>`);
      $('#ta-neste').onclick = () => { lukkModal(); A.startOkt(lagLeksjonsOkt(S, neste.tema, neste)); };
      $('#hopp').onclick = () => { lukkModal(); A.startOkt(lagLeksjonsOkt(S, l.tema, l)); };
    } else A.startOkt(lagLeksjonsOkt(S, l.tema, l));
  });
  $$('[data-kiste]', el).forEach(b => b.onclick = () => stiKiste(A, el, b.dataset.kiste, b.dataset.klar === '1'));
  $$('[data-uke]', el).forEach(b => b.onclick = () => { S.valgtTema = b.dataset.uke; A.lagre(); hjem(A, el); });
  setTimeout(() => $('.stein.na', el)?.scrollIntoView({ block: 'center', behavior: 'auto' }), 30);
}

function ukeSti(A, vt, neste, due) {
  const S = A.S;
  return D.temaer.map(t => {
    const tema = D.tema[t.id], aktiv = t.id === vt.id;
    const hode = `<div class="ukeskille">UKE ${t.uke} · ${esc(t.navn.toUpperCase())}${S.temaFullfort[t.id] ? ' ✓' : ''}</div>`;
    if (!tema) return hode + `<div class="stein laast" aria-label="${esc(t.navn)} kommer senere"><span class="rund" aria-hidden="true">${temaIkon(t)}</span><span class="navn">${esc(t.navn)}<br><span class="liten">${t.tekst ? esc(t.tekst) + ' · ' : ''}kommer etter demoen</span></span></div>`;
    if (!aktiv) {
      const f = telleNoder(tema).filter(l => S.leksjoner[l.id]?.ferdig).length;
      return hode + `<button class="stein ${S.temaFullfort[t.id] ? 'ferdig' : ''}" data-uke="${esc(t.id)}"><span class="rund" aria-hidden="true">${temaIkon(t)}</span><span class="navn">${esc(tema.navn)}<br><span class="liten">${f} av ${telleNoder(tema).length} · trykk for å velge</span></span></button>`;
    }
    let etter = false;
    const rep = due.length ? `<button class="stein rep" id="rep"><span class="rund" aria-hidden="true">${nodeIkon('repetisjon')}</span><span class="navn">${due.length} kort å friske opp</span></button>` : '';
    let alleForanFerdig = true;
    return hode + rep + tema.leksjoner.map(l => {
      const ferdig = S.leksjoner[l.id]?.ferdig;
      if (l.type === 'kiste') {
        // Kiste-node: den tegnede kista står fritt på stien. Klar når alt foran er fullført.
        const k = D.bel.kister[l.kiste], klar = alleForanFerdig && !ferdig;
        return `<button class="stein kiste ${ferdig ? 'apnet' : klar ? 'klar' : 'senere'}" data-kiste="${esc(l.id)}" data-klar="${klar ? 1 : 0}" aria-label="${esc(k.navn)}${ferdig ? ', åpnet' : klar ? ', klar til å åpnes' : ', fullfør nodene foran for å åpne'}">
          <img src="${esc(ferdig ? k.apen : k.lukket)}" alt=""></button>`;
      }
      if (!ferdig) alleForanFerdig = false;
      const erNeste = neste?.id === l.id, tidlig = etter && !ferdig;
      if (erNeste) etter = true;
      const merke = ferdig ? ic('check') : nodeIkon(l.type);
      const knapp = `<button class="stein ${ferdig ? 'ferdig' : ''} ${erNeste ? 'na' : ''} ${tidlig ? 'senere' : ''} ${l.type === 'temaprove' ? 'prove' : ''}" data-leksjon="${esc(l.id)}" ${tidlig ? 'data-tidlig="1"' : ''}>
        ${erNeste ? '<span class="boble" aria-hidden="true">Start!</span>' : ''}
        <span class="rund" aria-hidden="true">${merke}</span>
        <span class="navn">${esc(l.tittel)}${ferdig && l.type !== 'teori' ? `<br><span class="liten">beste ${S.leksjoner[l.id].beste} %</span>` : ''}</span></button>`;
      return erNeste ? `<div class="na-rad"><span class="ducky-ved">${A.duckyHTML('glad')}</span>${knapp}</div>` : knapp;
    }).join('');
  }).join('');
}

function temaVelger(A) {
  const S = A.S, vt = valgtTema(S);
  modal('Velg uke', `<div style="display:grid;gap:8px">${D.temaer.map(t => {
    const tema = D.tema[t.id], f = tema ? telleNoder(tema).filter(l => S.leksjoner[l.id]?.ferdig).length : 0;
    return `<button class="kortrad" data-velg="${esc(t.id)}" ${tema ? '' : 'disabled'} aria-pressed="${t.id === vt.id}">
      <span class="mestring" aria-hidden="true">${temaIkon(t)}</span>
      <span><b>Uke ${t.uke}: ${esc(t.navn)}</b><br><span class="liten">${tema ? `${f} av ${telleNoder(tema).length} fullført${S.temaFullfort[t.id] ? ' · bestått ✓' : ''}` : 'Kommer etter demoen'}</span></span>
      <span>${t.id === vt.id ? ic('check') : tema ? '' : ic('lock')}</span></button>`;
  }).join('')}</div>`);
  $$('[data-velg]').forEach(b => b.onclick = () => { S.valgtTema = b.dataset.velg; A.lagre(); lukkModal(); A.tegn(); });
}

// Kiste-node i stien.
function stiKiste(A, el, id, klar) {
  const S = A.S, l = Object.values(D.tema).flatMap(t => t.leksjoner).find(x => x.id === id), k = D.bel.kister[l.kiste];
  if (S.leksjoner[id]?.ferdig) { toast('Kista er allerede åpnet ✓'); return; }
  if (!klar) { toast('Fullfør nodene foran, så kan du åpne kista 🔒'); return; }
  modal(esc(k.navn), `<div class="kiste-vis"><img id="kiste-bilde" src="${esc(k.lukket)}" alt="${esc(k.navn)}, lukket"><p>Du har kommet hit på stien!</p>
    <div id="kiste-res" aria-live="polite"></div></div>
    <button class="knapp stor gul" id="apne" data-fokus>${ic('gift')} Åpne kista</button>`);
  $('#apne').onclick = () => {
    const r = apneStiKiste(S, l);
    if (!r) { lukkModal(); return; }
    const img = $('#kiste-bilde'); img.src = k.apen; img.alt = k.navn + ', åpen'; img.classList.add('hopp');
    lyd('kiste', S.innst.lyd);
    $('#kiste-res').innerHTML = `<p style="font-size:22px;font-weight:900">+${r.smuler} ${ikon('brodsmuler')}${r.xp ? `  +${r.xp} ${esc(D.ikoner.xp.emoji)}` : ''}</p>`;
    A.lagre();
    const b = $('#apne'); b.textContent = 'Kvakk, takk!'; b.onclick = () => { lukkModal(); hjem(A, el); };
  };
}

// Popup når et tema er bestått.
export function temaFerdig(A, temaId) {
  const S = A.S, i = D.temaer.findIndex(t => t.id === temaId), neste = D.temaer[i + 1];
  const klar = neste && D.tema[neste.id];
  modal('Temaet er i boks! 🎉', `<div style="display:grid;gap:10px;justify-items:center;text-align:center">
    <span style="width:140px">${A.duckyHTML('jubler', 'Ducky jubler')}</span>
    <p><b>${esc(D.tema[temaId].navn)}</b> er bestått, og stempelet ligger i samlingen din.</p>
    ${neste ? `<p>${klar ? `Klar for uke ${neste.uke}?` : `Uke ${neste.uke}, ${esc(neste.navn)}, kommer snart. Til da kan du repetere og øve videre.`}</p>` : '<p>Du har fullført alle ukene som finnes nå!</p>'}
  </div>
  ${klar ? `<button class="knapp stor rosa" id="begynn" data-fokus>Begynn på neste: ${esc(neste.navn)} ${ic('chevron-right')}</button>` : ''}
  <button class="knapp stor flat" data-lukk ${klar ? '' : 'data-fokus'}>Ikke nå, bli her</button>`);
  $('#begynn')?.addEventListener('click', () => { S.valgtTema = neste.id; A.lagre(); lukkModal(); location.hash = '#hjem'; A.tegn(); });
}

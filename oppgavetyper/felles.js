// Felles kode for valg-baserte oppgaver (flervalg og forutsi).
export function valgOppgave(o, api, { skjerm = false } = {}) {
  const el = document.createElement('div');
  el.className = 'valg-oppg';
  el.style.cssText = 'display:grid;gap:14px';
  const rekke = api.stokk(o.valg.map((t, i) => ({ t, i })));
  let valgt = null;
  el.innerHTML = (o.kode ? api.kodeblokk(o.kode, { hl: o.hl }) : '') +
    `<div class="valg" role="group" aria-label="Svaralternativer">` +
    rekke.map((v, n) => `<button data-i="${v.i}" aria-pressed="false"><span class="n" aria-hidden="true">${n + 1}</span>` +
      (skjerm ? `<span class="skjerm">${api.esc(v.t)}</span>` : `<span class="${o.kodevalg ? 'mono' : ''}">${api.esc(v.t)}</span>`) + `</button>`).join('') + `</div>`;
  const knapper = [...el.querySelectorAll('.valg button')];
  const velg = b => { if (el.dataset.låst) return; knapper.forEach(k => k.setAttribute('aria-pressed', k === b)); valgt = +b.dataset.i; api.endret(); };
  knapper.forEach(b => b.onclick = () => velg(b));
  return {
    el,
    harSvar: () => valgt !== null,
    sjekk() {
      el.dataset.låst = 1;
      const riktig = valgt === o.riktig;
      knapper.forEach(k => { const i = +k.dataset.i; if (i === o.riktig) k.classList.add('rett'); else if (i === valgt) k.classList.add('gal'); k.disabled = true; });
      return { riktig, fasit: o.valg[o.riktig] };
    },
    tast(k) { const n = +k; if (n >= 1 && n <= knapper.length) velg(knapper[n - 1]); }
  };
}

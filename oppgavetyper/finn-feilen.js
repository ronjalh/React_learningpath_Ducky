// Finn feilen: trykk på kodelinjen med feilen. Felt: kode, feilLinje (fra 1), forklaring.
export default {
  id: 'finn-feilen', navn: 'Finn feilen', ikon: '🐞',
  lag(o, api) {
    const el = document.createElement('div');
    el.innerHTML = api.kodeblokk(o.kode, { klikkbar: true });
    const linjer = [...el.querySelectorAll('button.l')];
    let valgt = null;
    const velg = b => { if (el.dataset.låst) return; linjer.forEach(l => l.setAttribute('aria-pressed', l === b)); valgt = +b.dataset.linje; api.endret(); };
    linjer.forEach(b => b.onclick = () => velg(b));
    return {
      el,
      harSvar: () => valgt !== null,
      sjekk() {
        el.dataset.låst = 1;
        linjer.forEach(l => { const n = +l.dataset.linje; if (n === o.feilLinje) l.classList.add('rett'); else if (n === valgt) l.classList.add('gal'); l.disabled = true; });
        return { riktig: valgt === o.feilLinje, fasit: `Linje ${o.feilLinje}` };
      },
      tast(k) { const n = +k; if (linjer[n - 1]) velg(linjer[n - 1]); }
    };
  }
};

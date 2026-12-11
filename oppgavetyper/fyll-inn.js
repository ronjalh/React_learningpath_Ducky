// Fyll inn: 1–2 hull (___) i koden fylles fra en ordbank. Trykk et hull, så en brikke (eller bare en brikke).
export default {
  id: 'fyll-inn', navn: 'Fyll inn', ikon: '✍️',
  lag(o, api) {
    const el = document.createElement('div');
    el.style.cssText = 'display:grid;gap:14px';
    let n = 0;
    const kode = api.kodeblokk(o.kode.replace(/___/g, '\u0000'), {
      hull: l => l.replace(/\u0000/g, () => `<button class="hull" data-h="${n}" aria-label="Hull ${++n}, tomt">&nbsp;</button>`)
    });
    const bank = api.stokk(o.bank.map((t, i) => ({ t, i })));
    el.innerHTML = kode + `<div class="bank" role="group" aria-label="Ordbank">${bank.map(b => `<button class="brikke" data-b="${b.i}">${api.esc(b.t)}</button>`).join('')}</div>`;
    const hull = [...el.querySelectorAll('.hull')], brikker = [...el.querySelectorAll('.brikke')];
    const fyll = Array(hull.length).fill(null);
    let aktiv = 0;
    const tegn = () => {
      hull.forEach((h, i) => {
        h.textContent = fyll[i] === null ? '   ' : o.bank[fyll[i]];
        h.classList.toggle('fylt', fyll[i] !== null); h.classList.toggle('aktiv', i === aktiv && !el.dataset.låst);
        h.setAttribute('aria-label', `Hull ${i + 1}: ${fyll[i] === null ? 'tomt' : o.bank[fyll[i]]}`);
      });
      brikker.forEach(b => b.classList.toggle('brukt', fyll.includes(+b.dataset.b)));
      api.endret();
    };
    hull.forEach((h, i) => h.onclick = () => { if (el.dataset.låst) return; if (fyll[i] !== null) fyll[i] = null; aktiv = i; tegn(); });
    const legg = b => {
      if (el.dataset.låst) return;
      const bi = +b.dataset.b, fra = fyll.indexOf(bi);
      if (fra >= 0) { fyll[fra] = null; aktiv = fra; tegn(); return; }
      fyll[aktiv] = bi;
      const tom = fyll.indexOf(null); aktiv = tom >= 0 ? tom : aktiv;
      tegn();
    };
    brikker.forEach(b => b.onclick = () => legg(b));
    tegn();
    return {
      el,
      harSvar: () => !fyll.includes(null),
      sjekk() {
        el.dataset.låst = 1;
        let alle = true;
        hull.forEach((h, i) => { const ok = o.bank[fyll[i]] === o.svar[i]; alle &&= ok; h.classList.add(ok ? 'rett' : 'gal'); h.disabled = true; });
        brikker.forEach(b => b.disabled = true);
        tegn();
        return { riktig: alle, fasit: o.svar.join('  ·  ') };
      },
      tast(k) { const n = +k; if (brikker[n - 1]) legg(brikker[n - 1]); }
    };
  }
};

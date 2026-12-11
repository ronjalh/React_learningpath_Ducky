// Dra og slipp: bygg kode av biter i riktig rekkefølge. Noen biter kan være feller (ekstra).
// Alternativ uten å dra: trykk en bit for å legge den til, bruk pilene for å flytte, ✕ for å fjerne.
// Felt: sporsmal, biter[] (riktig rekkefølge), ekstra[] (feller), forklaring.
export default {
  id: 'dra-slipp', navn: 'Dra og slipp', ikon: '🧩',
  lag(o, api) {
    const alle = [...o.biter, ...(o.ekstra || [])];
    const pool = api.stokk(alle.map((t, i) => i));
    let svar = [];
    let låst = false, resultat = null;
    const el = document.createElement('div');
    el.style.cssText = 'display:grid;gap:12px';
    el.innerHTML = `<div class="sone" aria-label="Koden din" role="list"></div>
      <p class="liten">Dra bitene opp, eller trykk på dem. Flytt med pilene.</p>
      <div class="bank" role="group" aria-label="Kodebiter"></div>`;
    const sone = el.querySelector('.sone'), bank = el.querySelector('.bank');
    const innrykk = t => /^(return|const|<|\{|\)|\/)/.test(t.trim()) && !/^function|^\}$/.test(t.trim()) ? '  ' : '';

    function tegn() {
      sone.innerHTML = svar.length ? svar.map((b, i) => `<div class="rad ${resultat ? (resultat[i] ? 'rett' : 'gal') : ''}" role="listitem">
          <button class="brikke" data-b="${b}" data-fra="sone" aria-label="${api.esc(alle[b])}, plass ${i + 1}. Trykk for å fjerne">${api.esc(innrykk(alle[b]) + alle[b])}</button>
          ${låst ? '' : `<button class="mini" data-opp="${i}" aria-label="Flytt opp" ${i === 0 ? 'disabled' : ''}>${api.ic('arrow-up')}</button>
          <button class="mini" data-ned="${i}" aria-label="Flytt ned" ${i === svar.length - 1 ? 'disabled' : ''}>${api.ic('arrow-down')}</button>`}
        </div>`).join('') : '<p class="tom">Koden din bygges her</p>';
      bank.innerHTML = pool.map(b => `<button class="brikke ${svar.includes(b) ? 'brukt' : ''}" data-b="${b}" data-fra="bank" ${svar.includes(b) || låst ? 'disabled' : ''}>${api.esc(alle[b])}</button>`).join('');
      api.endret();
    }
    function trykk(b, fra) {
      if (låst) return;
      if (fra === 'bank') svar.push(b); else svar = svar.filter(x => x !== b);
      tegn();
    }
    el.addEventListener('click', e => {
      if (låst || dro) return;
      const opp = e.target.closest('[data-opp]'), ned = e.target.closest('[data-ned]');
      if (opp) { const i = +opp.dataset.opp; [svar[i - 1], svar[i]] = [svar[i], svar[i - 1]]; tegn(); return; }
      if (ned) { const i = +ned.dataset.ned; [svar[i + 1], svar[i]] = [svar[i], svar[i + 1]]; tegn(); return; }
      const b = e.target.closest('.brikke'); if (b) trykk(+b.dataset.b, b.dataset.fra);
    });

    // Dra med finger eller mus (pointer events, virker på mobil).
    let dro = false, drag = null;
    el.addEventListener('pointerdown', e => {
      const b = e.target.closest('.brikke'); if (!b || låst || b.disabled) return;
      drag = { b, x: e.clientX, y: e.clientY, id: +b.dataset.b, fra: b.dataset.fra, kopi: null };
    });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!drag.kopi) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        const r = drag.b.getBoundingClientRect();
        drag.kopi = drag.b.cloneNode(true); drag.kopi.classList.add('drar');
        Object.assign(drag.kopi.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', pointerEvents: 'none', margin: 0 });
        drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
        document.body.appendChild(drag.kopi);
        drag.b.style.opacity = '.3';
      }
      e.preventDefault();
      drag.kopi.style.left = (e.clientX - drag.dx) + 'px'; drag.kopi.style.top = (e.clientY - drag.dy) + 'px';
      const sr = sone.getBoundingClientRect();
      sone.classList.toggle('over', e.clientY > sr.top && e.clientY < sr.bottom && e.clientX > sr.left && e.clientX < sr.right);
    }, { passive: false });
    window.addEventListener('pointerup', e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.kopi) return; // vanlig trykk håndteres av click
      dro = true; setTimeout(() => dro = false, 50);
      d.kopi.remove(); sone.classList.remove('over');
      const sr = sone.getBoundingClientRect();
      const iSone = e.clientY > sr.top - 20 && e.clientY < sr.bottom + 20 && e.clientX > sr.left && e.clientX < sr.right;
      svar = svar.filter(x => x !== d.id);
      if (iSone) {
        const rader = [...sone.querySelectorAll('.rad')].filter(r => +r.querySelector('.brikke').dataset.b !== d.id);
        let pos = rader.findIndex(r => { const rr = r.getBoundingClientRect(); return e.clientY < rr.top + rr.height / 2; });
        if (pos < 0) pos = svar.length;
        svar.splice(pos, 0, d.id);
      }
      tegn();
    });

    tegn();
    return {
      el,
      harSvar: () => svar.length > 0,
      sjekk() {
        låst = true;
        resultat = svar.map((b, i) => b === i);
        const riktig = svar.length === o.biter.length && resultat.every(Boolean);
        tegn();
        return { riktig, fasit: null, ekstra: riktig ? '' : api.kodeblokk(o.biter.map(t => innrykk(t) + t).join('\n')) };
      },
      tast(k) { const n = +k; const b = pool[n - 1]; if (b !== undefined && !svar.includes(b)) trykk(b, 'bank'); }
    };
  }
};

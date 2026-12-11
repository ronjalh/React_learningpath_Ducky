// Forklar for Ducky (gummiand-metoden): skriv med egne ord, sammenlign med sjekklista, kryss av ærlig.
// Felt: sporsmal, punkter[], modellsvar. Riktig når minst halvparten av punktene er med.
export default {
  id: 'forklar-ducky', navn: 'Forklar for Ducky', ikon: '🦆', forklar: true, knappTekst: ['Ferdig å forklare', 'Sjekk'],
  lag(o, api) {
    const el = document.createElement('div');
    el.style.cssText = 'display:grid;gap:12px';
    let steg = 1;
    el.innerHTML = `<label for="forklar-tekst" class="liten">Skriv med dine egne ord. Det trenger ikke være perfekt.</label>
      <textarea id="forklar-tekst" placeholder="Ducky, det funker sånn: …"></textarea>`;
    const ta = el.querySelector('textarea');
    ta.oninput = () => api.endret();
    return {
      el,
      knapp: () => steg === 1 ? 'Ferdig å forklare' : 'Sjekk',
      harSvar: () => steg === 2 || ta.value.trim().length >= 10,
      sjekk() {
        if (steg === 1) {
          steg = 2; ta.readOnly = true;
          el.insertAdjacentHTML('beforeend', `<p style="font-weight:900">Ducky lytter … Kryss av det du fikk med:</p>
            <div class="sjekkliste">${o.punkter.map((p, i) => `<label><input type="checkbox" data-p="${i}"><span>${api.esc(p)}</span></label>`).join('')}</div>`);
          return { steg: true };
        }
        const kryss = el.querySelectorAll('input:checked').length;
        el.querySelectorAll('input').forEach(i => i.disabled = true);
        return {
          riktig: kryss >= Math.ceil(o.punkter.length / 2),
          ekstra: `<p><b>Slik kunne du sagt det:</b> ${api.esc(o.modellsvar)}</p>`,
          egen: `Du fikk med ${kryss} av ${o.punkter.length} punkter.`
        };
      }
    };
  }
};

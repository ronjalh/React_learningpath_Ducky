// Syntaksfarger som i VS Code (Dark+ / Light+). Fargene ligger i stil/kode.css (.t-*).
import { esc } from './ui.js';

const KW = new Set(['const', 'let', 'var', 'function', 'class', 'new', 'typeof', 'this', 'true', 'false', 'null', 'undefined', 'async', 'await', 'of', 'in']);
const CTL = new Set(['return', 'if', 'else', 'for', 'while', 'import', 'export', 'default', 'from', 'switch', 'case', 'break', 'try', 'catch']);
const RE = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(<\/?)([A-Za-z][\w.]*)?|(\/?>)|([A-Za-z_$][\w$-]*)|(\d+(?:\.\d+)?)|([{}()[\]])|(=>|[=+\-*/.,;:!?&|])|(\s+)|(.)/gm;

// Gir én HTML-streng per linje.
export function farg(kode) {
  let iTagg = false, taggDybde = 0, dybde = 0, tekst = false, tekstDybde = 0;
  return kode.split('\n').map(linje => {
    let ut = '';
    tekst = false;
    RE.lastIndex = 0;
    let m;
    while ((m = RE.exec(linje))) {
      const [hel, kom, str, apne, taggnavn, lukk, ord, num, brk, pun] = m;
      const etter = linje.slice(RE.lastIndex);
      const nesteTegn = etter.trimStart()[0];
      if (kom) { ut += `<span class="t-com">${esc(kom)}</span>`; continue; }
      if (str && !(tekst && dybde === tekstDybde)) { ut += `<span class="t-str">${esc(str)}</span>`; continue; }
      if (apne !== undefined) {
        const før = linje.slice(0, m.index).trimEnd();
        const erTagg = før === '' || /[(=>{},:?&|]$/.test(før) || /\breturn$/.test(før) || tekst;
        if (erTagg && (taggnavn || etter[0] === '>' || apne === '</')) {
          ut += `<span class="t-tag">${esc(apne)}</span>`;
          if (taggnavn) ut += `<span class="${/^[A-Z]/.test(taggnavn) ? 't-comp' : 't-tag'}">${esc(taggnavn)}</span>`;
          iTagg = true; tekst = false; taggDybde = dybde;
          continue;
        }
        ut += `<span class="t-pun">${esc(hel)}</span>`; continue;
      }
      if (lukk) { ut += `<span class="t-tag">${esc(lukk)}</span>`; if (iTagg) { iTagg = false; tekst = true; tekstDybde = dybde; } continue; }
      if (tekst && dybde === tekstDybde && !brk) { ut += esc(hel); continue; }
      if (str) { ut += `<span class="t-str">${esc(str)}</span>`; continue; }
      if (ord) {
        let c = 't-var';
        if (iTagg && dybde === taggDybde) c = 't-attr';
        else if (CTL.has(ord)) c = 't-ctl';
        else if (KW.has(ord)) c = 't-kw';
        else if (nesteTegn === '(') c = 't-fn';
        else if (/^[A-Z]/.test(ord)) c = 't-comp';
        ut += `<span class="${c}">${esc(ord)}</span>`;
      }
      else if (num) ut += `<span class="t-num">${esc(num)}</span>`;
      else if (brk) {
        if ('{(['.includes(brk)) dybde++; else dybde = Math.max(0, dybde - 1);
        ut += `<span class="t-brk">${esc(brk)}</span>`;
      }
      else if (pun) ut += `<span class="t-pun">${esc(pun)}</span>`;
      else ut += esc(hel);
    }
    return ut;
  });
}

// Kodeblokk. hl = linjenumre (fra 1) som skal fremheves; resten dempes.
export function kodeblokk(kode, { hl = [], demp = true, klikkbar = false, hull = null } = {}) {
  const linjer = farg(kode);
  const harHl = hl?.length > 0;
  return `<div class="kode ${harHl && demp ? 'demp' : ''}" ${klikkbar ? 'role="group" aria-label="Kodelinjer, trykk for å velge"' : ''}>` +
    linjer.map((l, i) => {
      const n = i + 1, h = harHl && hl.includes(n) ? ' hl' : '';
      if (hull) l = hull(l, i);
      return klikkbar
        ? `<button class="l${h}" data-linje="${n}" aria-pressed="false"><span class="nr">${n}</span><span>${l || ' '}</span></button>`
        : `<div class="l${h}"><span class="nr" aria-hidden="true">${n}</span><span>${l || ' '}</span></div>`;
    }).join('') + '</div>';
}

// Inline kode i tekst: `slik` blir <code>.
export function inlineKode(t) { return esc(t).replace(/`([^`]+)`/g, '<code class="inkode">$1</code>'); }

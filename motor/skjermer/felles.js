// Felles hjelpere for skjermene.
import { D, ikon, ic, esc } from '../ui.js';
import { dagsmal } from '../belonning.js';

export const dagsmalFor = A => dagsmal(A.S);
export function alleLeksjoner() {
  return D.temaer.filter(t => D.tema[t.id]).flatMap(t => D.tema[t.id].leksjoner.filter(l => l.type !== 'kiste').map(l => ({ ...l, tema: D.tema[t.id] })));
}
export const pris = n => `${n} ${ikon('brodsmuler')}`;

// Nodene i et tema som teller som fremgang (kister teller ikke).
export const telleNoder = tema => tema.leksjoner.filter(l => l.type !== 'kiste');
// Tema-ikon: Lucide-ikonet fra leksjoner/index.json, ellers emojien.
export const temaIkon = (t, cls = '') => t.lucide ? ic(t.lucide, cls) : `<span aria-hidden="true">${esc(t.ikon)}</span>`;
// Ikon for en nodetype i stien (ikoner.json: node-<type>).
export const nodeIkon = type => ic(D.ikoner['node-' + type]?.lucide || 'star');

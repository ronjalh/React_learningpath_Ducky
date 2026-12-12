// Forutsi: les koden og gjett hva som vises. Svarene vises som små skjermer.
import { valgOppgave } from './felles.js';
export default { id: 'forutsi', navn: 'Forutsi', ikon: '🔮', lag: (o, api) => valgOppgave(o, api, { skjerm: true }) };

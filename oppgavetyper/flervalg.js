// Flervalg: velg ett av flere svar. Felt: sporsmal, valg[], riktig (indeks), kode?, kodevalg?, forklaring.
import { valgOppgave } from './felles.js';
export default { id: 'flervalg', navn: 'Flervalg', ikon: '🔘', lag: (o, api) => valgOppgave(o, api) };

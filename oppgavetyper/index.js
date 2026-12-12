// Register over oppgavetyper. Ny type = ny fil i denne mappa + én linje her.
// Hver type eksporterer { id, navn, ikon, lag(oppgave, api) } og lag() gir tilbake
// { el, harSvar(), sjekk() -> { riktig, steg?, ekstra? }, tast?(tast) }.
import flervalg from './flervalg.js';
import fyllInn from './fyll-inn.js';
import draSlipp from './dra-slipp.js';
import finnFeilen from './finn-feilen.js';
import forutsi from './forutsi.js';
import forklarDucky from './forklar-ducky.js';

export const TYPER = Object.fromEntries([flervalg, fyllInn, draSlipp, finnFeilen, forutsi, forklarDucky].map(t => [t.id, t]));

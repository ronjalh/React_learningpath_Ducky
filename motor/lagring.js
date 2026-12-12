// Lagring: artifactens database (følger deg mellom mobil og PC), med nettleseren som reserve.
const LOKAL = 'ducky-react-v1';
let db = null, ref = null, lastetFraDb = false, skriver = false, venter = null;

export const tomTilstand = () => ({
  v: 1, updated: 0, xp: 0, smuler: 0,
  dager: {}, tellere: {}, kort: {}, oppg: {}, leksjoner: {}, temaFullfort: {}, bokmerker: {},
  eid: {}, pa: null, puter: 0, puteBrukt: {}, stempler: {}, badges: {}, event: {},
  innst: { modus: 'auto', lyd: true, rolig: false }
});

function lesLokal() { try { const s = localStorage.getItem(LOKAL); return s ? JSON.parse(s) : null; } catch { return null; } }
function skrivLokal(S) { try { localStorage.setItem(LOKAL, JSON.stringify(S)); } catch { /* full eller blokkert */ } }

function fyllUt(S) { const t = tomTilstand(); for (const k in t) if (S[k] === undefined) S[k] = t[k]; S.innst = { ...t.innst, ...S.innst }; return S; }

// Henter lokalt med en gang, og databasen når den svarer. kallTilbake får nyere data fra databasen.
export function start(kallTilbake) {
  const lokal = lesLokal();
  const S = fyllUt(lokal || tomTilstand());
  (async () => {
    try {
      for (let i = 0; i < 30 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 100));
      if (!window.claude?.use) return;
      db = await window.claude.use('db');
      const user = await window.claude.use('user');
      if (!db || !user) return;
      const id = await user.id();
      ref = db.collection('data/users/' + id).doc('progress');
      const svar = await Promise.race([ref.get(), new Promise((_, nei) => setTimeout(() => nei(new Error('tidsavbrudd')), 10000))]);
      if (svar.metadata?.fromCache && !svar.exists) { /* vet ikke ennå; prøv igjen senere */ return; }
      lastetFraDb = true;
      if (svar.exists) {
        const fraDb = fyllUt(JSON.parse(svar.data().state));
        if ((fraDb.updated || 0) > (S.updated || 0)) { skrivLokal(fraDb); kallTilbake(fraDb); return; }
      }
      if ((S.updated || 0) > 0) lagre(S, { tidsstempel: false });
    } catch (e) { console.warn('Database utilgjengelig, bruker nettleseren', e); }
  })();
  return S;
}

export function lagre(S, { tidsstempel = true } = {}) {
  if (tidsstempel) S.updated = Date.now();
  skrivLokal(S);
  if (!ref || !lastetFraDb) return;
  venter = S;
  if (skriver) return;
  (async () => {
    skriver = true;
    while (venter) {
      const neste = venter; venter = null;
      try { await ref.set({ state: JSON.stringify(neste), updated: neste.updated }); }
      catch (e) { console.warn('Kunne ikke lagre i databasen', e); }
    }
    skriver = false;
  })();
}

// 🚩 Rapporter feil: lagres i en egen samling som Claude kan lese.
export async function rapporter(rapport) {
  const r = { ...rapport, tid: new Date().toISOString() };
  try {
    const d = db || (window.claude?.use ? await window.claude.use('db') : null);
    if (!d) throw new Error('ingen database');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await d.collection('rapporter').doc(id).set(r);
    return true;
  } catch (e) {
    try { const l = JSON.parse(localStorage.getItem('ducky-rapporter') || '[]'); l.push(r); localStorage.setItem('ducky-rapporter', JSON.stringify(l)); } catch { }
    return false;
  }
}

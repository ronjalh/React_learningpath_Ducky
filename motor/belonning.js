// Regler for XP, dagsmål, kister, streak, spaced repetition, stempler, badges og events.
// Tallene og tekstene ligger i belonninger.json og events/*.json.
import { D, dato, plussDager, dagerMellom, tilfeldig } from './ui.js';

export const INTERVALL = [1, 3, 7, 14, 30]; // Leitner-bokser 1–5, dager til neste repetisjon

export function dag(S, ds = dato()) {
  return (S.dager[ds] ||= { okter: 0, riktige: 0, rad: 0, nyeKort: 0, repRiktige: 0, oktUtenHint: 0, forklar: 0, bugs: 0, lesteKort: 0, hentet: {}, kuler: 0, taIgjen: 0, hoy: [] });
}
const teller = (S, k) => S.tellere[k] || 0;
const leggTil = (S, k, n = 1) => { S.tellere[k] = teller(S, k) + n; };

// ---------- dagsmål ----------
function frø(ds) { let h = 2166136261; for (const c of ds) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
export function dagsmal(S, ds = dato()) {
  const cfg = D.dagsmal, d = dag(S, ds), r = frø(ds);
  let valgt = (d.mal || []).map(id => cfg.roterende.find(m => m.id === id)).filter(Boolean);
  if (!valgt.length) {
    // Velges én gang per dag. Repetisjonsmål bare når det finnes kort å repetere.
    const harKort = Object.values(S.kort).some(k => k.boks > 0);
    const pool = cfg.roterende.filter(m => harKort || m.type !== 'repRiktige');
    while (valgt.length < cfg.antallRoterende && pool.length) valgt.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    d.mal = valgt.map(m => m.id);
  }
  return [{ ...cfg.hoved, hoved: true }, ...valgt].map(m => {
    const verdi = Math.min(m.mal, d[m.type] || 0);
    return { ...m, verdi, ferdig: verdi >= m.mal, hentet: !!d.hentet[m.id] };
  });
}

export function apneKiste(S, malId) {
  const m = dagsmal(S).find(x => x.id === malId);
  if (!m || !m.ferdig || m.hentet) return null;
  const k = D.bel.kister[m.kiste], [a, b] = k.brodsmuler;
  const smuler = a + Math.floor(Math.random() * (b - a + 1));
  S.smuler += smuler; S.xp += k.xp; dag(S).hentet[m.id] = true; leggTil(S, 'kister');
  return { kiste: k, smuler, xp: k.xp, mal: m };
}

// ---------- streak (ingen straff: streak-pute redder en glemt dag) ----------
const aktiv = (S, ds) => (S.dager[ds]?.okter || 0) > 0 || S.puteBrukt[ds];
export function brukPuteVedBehov(S) {
  const i = dato(), igaar = plussDager(i, -1), forgaars = plussDager(i, -2);
  if (!aktiv(S, igaar) && aktiv(S, forgaars) && S.puter > 0) { S.puter--; S.puteBrukt[igaar] = true; return true; }
  return false;
}
export function streak(S) {
  let ds = dato(), n = 0;
  if (!aktiv(S, ds)) ds = plussDager(ds, -1);
  while (aktiv(S, ds)) { n++; ds = plussDager(ds, -1); }
  return n;
}
export function dagerSidenSist(S) {
  const dager = Object.keys(S.dager).filter(d => S.dager[d].okter > 0).sort();
  return dager.length ? dagerMellom(dager.at(-1), dato()) : null;
}

// ---------- spaced repetition (Leitner) ----------
export function mestring(S, kortId) {
  const b = S.kort[kortId]?.boks || 0;
  return b === 0 ? null : b <= 2 ? 'fro' : b <= 4 ? 'kvist' : 'tre';
}
export function forfalte(S) {
  const i = dato();
  return Object.entries(S.kort).filter(([, k]) => k.boks > 0 && k.neste <= i).map(([id]) => id);
}
function oppdaterKort(S, id, bra) {
  const k = S.kort[id] ||= { boks: 0, neste: dato() };
  k.boks = bra ? Math.min(5, k.boks + 1) : 1;
  k.neste = plussDager(dato(), INTERVALL[k.boks - 1]);
  k.sist = dato();
}
export function xpFaktor(S, kortId) {
  const x = D.bel.xp, k = S.kort[kortId];
  if (!k || k.boks === 0) return x.nyttKort;
  if (k.neste <= dato()) return x.repetisjonForfalt;
  if (k.boks >= 4) return x.alleredeMestret;
  return 1;
}

// ---------- events (julekalender m.m.) ----------
export function aktiveEvents(ds = dato()) { return D.events.filter(e => ds >= e.fra && ds <= e.visTil); }
export function evTilstand(S, ev) { return (S.event[ev.id] ||= { kuler: [], luker: {}, premie: null }); }
export function giKule(S, ev, type, ds = dato(), { tellMaks = true } = {}) {
  if (ds > ev.til || ds < ev.fra) return null;
  const d = dag(S, ds);
  if (tellMaks && d.kuler >= ev.regler.maksPerDag) return null;
  const st = evTilstand(S, ev);
  const bilde = type === 'vanlig' ? ev.kuler.vanlig[st.kuler.length % ev.kuler.vanlig.length] : ev.kuler[type];
  const kule = { type, dato: ds, bilde };
  st.kuler.push(kule); if (tellMaks) d.kuler++;
  return kule;
}
export function sjekkPremie(S, ev) {
  const st = evTilstand(S, ev);
  if (st.premie || st.kuler.length < ev.stjerneVed) return null;
  st.premie = dato();
  S.stempler[ev.premie.stempel.id] = dato();
  if (ev.premie.antrekk) S.eid[ev.premie.antrekk] = true;
  return ev.premie;
}

// ---------- stempler og badges ----------
export function badgeTeller(S, b) { return b.teller === 'lengsteStreak' ? Math.max(teller(S, 'lengsteStreak'), streak(S)) : teller(S, b.teller); }
export function badgeNiva(S, b) { const v = badgeTeller(S, b); let n = -1; b.grenser.forEach((g, i) => { if (v >= g) n = i; }); return n; }
function sjekkStempler(S) {
  const nye = [];
  for (const s of D.bel.stempler) {
    if (S.stempler[s.id]) continue;
    const n = s.nar;
    const ok = n.type === 'temaFullfort' ? S.temaFullfort[n.tema] : teller(S, n.type) >= n.mal;
    if (ok) { S.stempler[s.id] = dato(); nye.push(s); }
  }
  return nye;
}
function sjekkBadges(S) {
  const opp = [];
  for (const b of D.bel.badges) {
    const n = badgeNiva(S, b), før = S.badges[b.id] ?? -1;
    if (n > før) { S.badges[b.id] = n; opp.push({ badge: b, niva: n }); }
  }
  return opp;
}

// ---------- når en økt er ferdig ----------
// res: { type, leksjonId, temaId, svar:[{id,kort,riktig,rep,type,a11y}], hint, kortLest:[ids], forklar, maksRad }
export function registrerOkt(S, res) {
  const d = dag(S), førMal = new Set(dagsmal(S).filter(m => m.ferdig).map(m => m.id));
  const førsteSvar = new Map();
  for (const s of res.svar) if (!førsteSvar.has(s.id)) førsteSvar.set(s.id, s);
  let xp = 0, riktige = 0;
  const perKort = {};
  for (const s of førsteSvar.values()) {
    (perKort[s.kort] ||= []).push(s.riktig);
    const o = S.oppg[s.id] ||= { r: 0, f: 0 };
    o.sist = dato();
    if (s.riktig) {
      o.r++; riktige++;
      xp += Math.round(D.bel.xp.riktig * xpFaktor(S, s.kort));
      if (s.rep) { d.repRiktige++; leggTil(S, 'repRiktige'); }
      if (s.type === 'finn-feilen') { d.bugs++; leggTil(S, 'bugs'); }
      if (s.a11y) leggTil(S, 'a11y');
    } else o.f++;
  }
  const nye = (res.kortLest || []).filter(k => !S.kort[k] || S.kort[k].boks === 0);
  for (const [k, l] of Object.entries(perKort)) oppdaterKort(S, k, l.every(Boolean));
  for (const k of res.kortLest || []) if (!S.kort[k]) oppdaterKort(S, k, true);
  xp += D.bel.xp.fullfortOkt;
  S.xp += xp;
  d.okter++; d.riktige += riktige; d.rad = Math.max(d.rad, res.maksRad || 0);
  d.nyeKort += nye.length; d.lesteKort += (res.kortLest || []).length;
  if (!res.hint && res.svar.length) d.oktUtenHint++; // en ren teori-økt teller ikke som «uten hint»
  d.forklar += res.forklar || 0; leggTil(S, 'forklar', res.forklar || 0);
  leggTil(S, 'okter');
  if (res.type === 'repetisjon') leggTil(S, 'repOkter');
  if (res.hoydepunkt && !d.hoy.includes(res.hoydepunkt)) d.hoy.push(res.hoydepunkt);
  S.tellere.lengsteStreak = Math.max(teller(S, 'lengsteStreak'), streak(S));

  if (res.leksjonId) {
    const l = S.leksjoner[res.leksjonId] ||= { ferdig: 0, beste: 0 };
    l.ferdig++; l.beste = Math.max(l.beste, Math.round(100 * riktige / Math.max(1, førsteSvar.size)));
  }
  const varBestatt = !!S.temaFullfort[res.temaId];
  if (res.temaId && res.type === 'temaprove' && riktige / Math.max(1, førsteSvar.size) >= 0.6) S.temaFullfort[res.temaId] = dato();

  const nyeMal = dagsmal(S).filter(m => m.ferdig && !førMal.has(m.id));
  const kuler = [];
  let premie = null;
  for (const ev of aktiveEvents()) {
    for (let i = 0; i < nyeMal.length; i++) { const k = giKule(S, ev, 'vanlig'); if (k) kuler.push(k); }
    if (!res.hint && res.svar.length && !evTilstand(S, ev).kuler.some(k => k.type === 'utenHint' && k.dato === dato())) { const k = giKule(S, ev, 'utenHint'); if (k) kuler.push(k); }
    const st = streak(S);
    if (d.okter === 1 && st > 0 && st % 3 === 0) { const k = giKule(S, ev, 'streak'); if (k) kuler.push(k); }
    premie = sjekkPremie(S, ev) || premie;
  }
  const stempler = sjekkStempler(S), badges = sjekkBadges(S);
  const nyttTema = !varBestatt && S.temaFullfort[res.temaId] ? res.temaId : null;
  return { nyttTema, xp, riktige, antall: førsteSvar.size, perKort, nyeMal, kuler, premie, stempler, badges };
}

// Kiste-node i stien: åpnes én gang, når alle nodene foran den i temaet er fullført.
export function apneStiKiste(S, node) {
  if (S.leksjoner[node.id]?.ferdig) return null;
  const k = D.bel.kister[node.kiste], [a, b] = k.brodsmuler;
  const smuler = a + Math.floor(Math.random() * (b - a + 1));
  S.smuler += smuler; S.xp += k.xp; leggTil(S, 'kister');
  S.leksjoner[node.id] = { ferdig: 1, beste: 0, apnet: dato() };
  return { kiste: k, smuler, xp: k.xp };
}

export function etterKiste(S) { return { stempler: sjekkStempler(S), badges: sjekkBadges(S) }; }

// Ukas høydepunkt til PP (veileder): kort tekst hun kan kopiere.
export function ukasHoydepunkt(S, nesteTittel) {
  const i = dato(); let okter = 0, riktige = 0; const hoy = [];
  for (let n = 0; n < 7; n++) { const d = S.dager[plussDager(i, -n)]; if (!d) continue; okter += d.okter; riktige += d.riktige; for (const h of d.hoy || []) if (!hoy.includes(h)) hoy.push(h); }
  const lærte = hoy.length ? `Jeg har lært ${hoy.slice(0, 3).join(', og ')}.` : 'Jeg har kommet i gang med React.';
  return `Ukas høydepunkt: ${okter} ${okter === 1 ? 'økt' : 'økter'} og ${riktige} riktige oppgaver i React denne uka. ${lærte}${nesteTittel ? ` Neste steg: ${nesteTittel}.` : ''}`;
}
export { tilfeldig };

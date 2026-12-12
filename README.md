# Ducky lærer React 🦆

En liten treningsapp i Duolingo-stil for å lære React, med anda Ducky som følgesvenn.
Du leser korte teorikort og løser oppgaver som flervalg, fyll inn, dra og slipp,
finn feilen, forutsi og «forklar for Ducky». Fremgang gir XP, brødsmuler, kister,
stempler, badges og en julekalender med juletre.

Stien starter med JavaScript-grunnmuren (variabler, funksjoner, lister, DOM, HTML og CSS)
og går videre til React (props, og flere temaer etter hvert).

## Prøv appen

👉 **https://ronjalh.github.io/React_learningpath_Ducky/**

Fremgangen lagres i nettleseren din (localStorage) på den enheten du bruker.
Bytter du nettleser eller tømmer nettleserdata, starter du på nytt.

## Vil du ha din egen versjon i Claude?

Da kan fremgangen din følge deg mellom mobil og PC via Claude-kontoen din.
Gi Claude lenken til dette repoet og skriv for eksempel:

> Hent filene fra https://github.com/ronjalh/React_learningpath_Ducky og publiser
> dem som en artifact til meg, med index.html i roten og alle mappene som de er.
> Appen lagrer fremgang med `window.claude.use('db')` i samlingen
> `data/users/{bruker-id}` (dokumentet `progress`), og feilrapporter i `rapporter`.
> Sørg for at artifacten får lov til å bruke databasen.

Appen virker også uten databasen; da bruker den nettleseren som lager.

## Kjøre lokalt

Appen er bare statiske filer, men må serveres over http (ikke åpnes som fil):

```
python3 -m http.server
```

Åpne så http://localhost:8000.

## Hvor ting ligger

- `leksjoner/` – temaene og oppgavene (én JSON-fil per tema, rekkefølgen i `index.json`)
- `oppgavetyper/` – koden for hver oppgavetype
- `motor/` – selve appen (lagring, økter, belønninger, skjermer)
- `belonninger.json`, `butikk.json`, `ducky.json`, `ikoner.json`, `events/` – innhold og premier
- `stil/` – CSS
- `assets/` – Ducky, kister, stempler, badges og julebildene

# CLAUDE.md

Guida per Claude Code su questo repository.

## Progetto
**Lista Spesa** — PWA (web app) per la lista della spesa collaborativa.
- L'app è interamente in **`index.html`** (HTML + CSS + JS inline, niente build step).
- `manifest.json` e `sw.js` completano la PWA; `sw.js` fa caching network-first.
- `vendor/qrcode.js` (qrcode-generator 2.0.4, MIT) è caricato su richiesta solo per il codice QR
  dell'invito: non modificarlo a mano.
- Persistenza: **Firebase Realtime Database** se configurato, altrimenti **localStorage** (modalità locale).
  La configurazione di base è `DEFAULT_FB_CONFIG` in `index.html`; un dispositivo può usarne una
  diversa (`localStorage['fbConf']`), che il link di invito porta con sé (`#list=…&cfg=…`).
- Chi crea una lista online ne è il **proprietario** (`meta/createdBy`): le impostazioni della lista
  (`LIST_PREFS`, in `lists/{id}/settings`) e le azioni di gestione le decide lui (`canManage()`,
  `ownerOnly()`); gli altri le ereditano. Il controllo è solo nell'app, non nelle regole del database.
- La piantina di un negozio si passa a un'altra lista con un link (`#plan=PL…`, copia in
  `lists/PL…/plan`) o un file: vedi `buildPlan()` / `importPlan()`.
- Nuovo prodotto da foto (`scanProductPhoto()`): codice a barre con `BarcodeDetector` e ricerca su
  Open Food Facts (va inviato solo il numero del codice), altrimenti OCR locale con Tesseract.js.
  Nei test sono simulati: nessuna chiamata esterna.
- Hosting statico (GitHub Pages). Nessun backend.

## Convenzioni

### Versione app — INCREMENTARE A OGNI NUOVA PR
A **ogni nuova PR** incrementare la costante `APP_VERSION` in `index.html`
(mostrata in fondo al pannello ⚙️ Impostazioni).
- Default: incremento di **patch** (es. `1.0.7` → `1.0.8`).
- Incremento **minor** (es. `1.1.0`) per funzionalità rilevanti.
- Includere il bump nello stesso branch/PR della modifica.

### Workflow Git
- Sviluppo su branch `claude/<descrizione>`, PR verso `main`.
- Non aprire una PR se non richiesto esplicitamente.

## Verifiche
- **Test automatici**: `npm test` (oppure `node tests/run.js [filtro]`). Esegue il controllo
  sintattico dello script inline e tutte le suite in `tests/*.test.js`, che aprono l'app in
  un Chromium headless a dimensione telefono con dati di prova. Serve `playwright`
  (`npm install`, poi `npx playwright install chromium` se il browser non c'è).
- Le stesse suite girano in GitHub Actions a ogni PR e a ogni push su `main`
  (`.github/workflows/test.yml`).
- **Ogni modifica al comportamento va accompagnata da un test** in `tests/`: una suite nuova
  o un controllo in più in una esistente. L'harness è `tests/lib.js` (`open()` apre l'app,
  `ok()` registra un controllo, `done()` chiude).
- Firebase non è raggiungibile dai test: le suite che ne hanno bisogno simulano il database
  in memoria (vedi `shared-presence.test.js` e `stores-database.test.js`).
- Controllo sintattico veloce senza browser: estrarre il blocco `<script>` più lungo e
  lanciare `node --check`.

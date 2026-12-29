# VoltManager – landing page

Sito statico di [VoltManager](https://github.com/Albix4563/VoltManager), app open source per gestire i piani energetici di Windows.

- Piano e criteri: [docs/PLAN.md](docs/PLAN.md)
- Regole di collaborazione: [AGENTS.md](AGENTS.md)
- Fatti verificati per i testi: [content/facts.json](content/facts.json)

Test (Node.js 22 o successivo): `npm test`

## Sviluppo locale
Node.js 22+; non serve `npm install`. `npm run build` genera il sito in `dist/`.
`npm run dev` rigenera e serve solo su loopback: apri
`http://127.0.0.1:4173/voltmanager-landing/` (o la radice). Per cambiare porta usa
la variabile `PORT`. Dopo modifiche alle sorgenti, rilancia la build. Nessuna pubblicazione.

## Divisione dei file
- T1: `src/shell/` (documento, barra, temi, navigazione e piè di pagina),
  `scripts/` (build e server), `assets/` (risorse statiche). I colori CSS
  `--background`, `--surface`, `--elevated`, `--primary`, `--secondary`,
  `--hover`, `--text`, `--muted`, `--border` vengono creati da `content/facts.json`.
- T2 può cambiare autonomamente `src/hero/{partial.html,hero.css,hero.js,locales/}`
  e aggiungere i propri file in `assets/hero/`, `tests/hero*.test.js`.
- T3 ha `src/sections/{partial.html,sections.css,sections.js,locales/}`,
  `assets/sections/` e `tests/sections*.test.js`. I link con `data-release="installer"`
  hanno già l’URL fallback nei tre punti principali: lo script T3 può aggiornarli
  senza modificare shell o hero. Per le immagini usare `{{root}}assets/sections/…`.

Le quattro lingue sono indipendenti in ciascun blocco: ogni dizionario usa le
stesse chiavi per it/en/es/zh. Nei partial i valori `{{chiave}}` sono testo
escapato; `{{root}}`, `{{repo}}` e `{{release}}` sono forniti dalla build.
Gli ID di navigazione comuni sono `overview`, `why`, `features`, `privacy`,
`download`, `faq`: mantieni un solo elemento con `data-section` per ciascuno
e conserva gli ID in tutte le lingue per il cambio sezione. Il marcatore
`{{nojs_ID}}` inserisce un selettore lingua locale alla sezione senza JavaScript. La lingua si sceglie
manualmente; il tema usa soltanto una preferenza locale facoltativa.
I JS dei blocchi sono moduli nativi caricati separatamente.

### Risorse
Inter (Latin variable, Fontsource `@fontsource-variable/inter@5.2.8`): il file
è incluso in `assets/fonts/` insieme alla licenza OFL 1.1. In cinese si usano font
di sistema. Il marchio in `assets/mark.svg` ridisegna la spina e il monitor del logo
originale dell'app (`Dev:src/VoltManager/wwwroot/images/project_logo.png`).
Gli altri segni sono SVG/CSS locali, senza librerie o font di icone.

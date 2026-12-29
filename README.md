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
di sistema. Il logo in `assets/logo.png` è quello originale dell'app, senza ritocchi: l'immagine 256×256
contenuta in `VoltManager:src/VoltManager/Assets/voltmanager.ico`. Il riquadro chiaro è CSS
e serve a renderlo leggibile sui temi scuri; `assets/favicon.png` è la stessa composizione.
Gli altri segni sono SVG/CSS locali, senza librerie o font di icone.

## Contenuti e anteprima social
Aggiorna i fatti verificati in `content/facts.json` solo dopo concordato riscontro.
I testi sono nei tre gruppi `src/{shell,hero,sections}/locales/{it,en,es,zh}.json`:
modifica tutte e quattro le lingue mantenendo le stesse chiavi e rilancia `npm test && npm run build`.
La descrizione e il testo alternativo social sono nel gruppo shell; il generatore crea
titoli, Open Graph, URL canonici, alternative linguistiche, SoftwareApplication e sitemap
senza contattare servizi esterni. Per nascondere **entrambe** le note sulla nuova grafica
cambia `data-preview-note="on"` in `"off"` una sola volta in `src/sections/partial.html`.

## Pubblicazione: solo su decisione dell'utente
Un commit o una PR non pubblicano il sito. Il workflow `pages-manual.yml` resta inattivo
finché l'utente non approva la versione locale. **Solo allora**, e a cura dell'utente:
impostare la visibilità concordata, abilitare Settings → Pages → Source: GitHub Actions,
quindi Actions → «Pubblica su GitHub Pages (manuale)» → Run workflow → branch `main`.
Il workflow verifica i test e pubblica soltanto `dist/`; un altro branch viene ignorato.
L'indirizzo previsto è `https://albix4563.github.io/voltmanager-landing/`.
Per ritirare il sito disattivare Pages: questo non modifica l'app VoltManager.

## Schermate e immagini
Le catture della vera interfaccia Dev (commit app `1802dc8`) fornite da Claude sono `assets/sections/plans.webp` e
`monitor.webp`, 1280×720, senza dati personali. Sono state acquisite in Edge su Windows, con host simulato, dati di esempio e interfaccia in italiano; non sono catture dell’app nativa su un sistema reale. Il primo scatto mostra il tema Midnight Blue, il secondo White. Non sono stati ridisegnati né marchio né indicatori. La build richiede entrambi i file e ne verifica le dimensioni. Le didascalie e le descrizioni accessibili
sono nelle quattro traduzioni di sections (chiavi `plansScreen`, `plansAlt`,
`monitorScreen`, `monitorAlt`). L'icona e le linee della card social sono grafica
locale originale; sorgente `docs/social-card.svg`, anteprima PNG 1200×630 in
`assets/social/voltmanager.png` (Inter incluso, OFL). Nessuna immagine esterna.

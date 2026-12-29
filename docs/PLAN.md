# Piano – Landing page di VoltManager

## Obiettivo
Far capire in pochi secondi cosa fa VoltManager, perché installarlo, e portare al download dell'ultima versione stabile.
Pubblico: chi usa un PC Windows, soprattutto un portatile, anche senza competenze tecniche.
Azione principale: scaricare l'installer.

## Idea centrale
La pagina si comporta come l'app. Il selettore Risparmio / Bilanciato / Prestazioni nella hero cambia l'energia dell'intera pagina.

- **Sfondo**: linee di corrente animate (canvas o WebGL, senza librerie) che confluiscono nella finestra dell'app. Risparmio: poche e lente. Bilanciato: ritmo medio. Prestazioni: fitte, veloci e luminose. Reagiscono con discrezione al puntatore.
- **Intensità**: spettacolare nella hero, calma dietro ai testi.
- **Consumi**: ferma con scheda nascosta; immagine statica con `prefers-reduced-motion` o senza canvas/WebGL; risoluzione limitata sugli schermi ad alta densità; Risparmio riduce davvero i fotogrammi.
- **Stile Fluent Compact**: Inter, bordi da 1 px, raggi di 4-6 px, schede piatte. Midnight Blue predefinito; Black e White selezionabili. Colori da `content/facts.json`.
- **Da evitare**: gradienti viola, macchie decorative, card dentro card, frasi generiche.

## Contenuto della pagina
1. **Barra**: logo, ancore, lingua, tema, download.
2. **Hero**: frase diretta, download, selettore del piano, replica interattiva della finestra dell'app, indicata come demo con valori di esempio.
3. **Perché installarla**: gestione a mano contro automatica in situazioni reali (scolleghi il caricatore, avvii un gioco, guardi un film).
4. **Funzioni**: automazioni, piani e parametri, monitoraggio e batteria, mantieni attivo, accesso rapido. Con screenshot veri.
5. **Privacy e codice aperto**.
6. **Download**: installer, portable, checksum, versione e dimensione, requisiti.
7. **FAQ**: amministratore, aggiornamenti automatici, disinstallazione, portable.
8. **Piè di pagina**: GitHub, licenza MIT, segnalazione problemi.

Nota breve vicino agli screenshot e al download: la nuova grafica è in arrivo, la versione stabile attuale ha ancora quella precedente. Deve potersi togliere cambiando una sola impostazione.

## Scelte tecniche
- HTML, CSS e JavaScript standard. Un piccolo generatore Node senza dipendenze crea `dist/` da un modello e dai file di lingua.
- Indirizzi: `/` italiano, `/en/`, `/es/`, `/zh/` (cinese semplificato), con `hreflang`. Nessun reindirizzamento automatico; la scelta della lingua è esplicita.
- Percorsi relativi, perché il sito vive in `/voltmanager-landing/`.
- Download: l'API GitHub `releases/latest` esclude le versioni alpha di Dev. Il file si sceglie con i modelli in `facts.json`; gli URL ricevuti si accettano solo se puntano alle release di `Albix4563/VoltManager`. Senza JavaScript, con errore o limite dell'API, il pulsante apre la pagina dell'ultima release.
- Font Inter e icone ospitati nel sito, con le rispettive licenze.

## Task
| # | Task | Dipende da |
|---|---|---|
| T1 | Base: generatore, 4 lingue, 3 temi, barra, piè di pagina, struttura responsive, test e CI | – |
| T2 | Hero: sfondo energetico, selettore del piano, replica interattiva | T1 |
| T3 | Contenuti: sezioni 3-7, download, testi completi nelle 4 lingue | T1 |
| T4 | Finitura: screenshot, SEO e anteprima social, accessibilità, prestazioni, workflow Pages solo manuale | T2, T3 |

T2 e T3 possono procedere in parallelo e devono usare file separati.

## Criteri di accettazione generali
- Verificata a 390x844, 768x1024 e 1440x900, nelle 4 lingue e nei 3 temi, senza scorrimento orizzontale né testi tagliati.
- WCAG 2.2 AA: tastiera, focus visibile, contrasto, movimento ridotto.
- Lighthouse mobile: almeno 90 in Prestazioni e 95 in Accessibilità, Best practice e SEO.
- La pagina resta leggibile e il download utilizzabile senza JavaScript.
- Chiavi di traduzione identiche in tutte le lingue, verificate da un test.
- Nessuna affermazione elencata in `forbiddenClaims`.

## Divisione del lavoro
- **dot**: implementazione, test, revisione completa di ogni PR.
- **Claude (PC Windows)**: screenshot reali della nuova interfaccia senza dati personali, prove su Windows, controllo dei fatti, accettazione e merge.
- **Utente**: approvazione visiva e pubblicazione.

## Pubblicazione
1. Il repo nasce privato.
2. A lavoro finito l'utente prova la pagina in locale.
3. Solo con il suo ok il repo diventa pubblico e si attiva GitHub Pages su `https://albix4563.github.io/voltmanager-landing/`, lo stesso indirizzo già indicato nel README dell'app.
4. Per tornare indietro basta disattivare Pages: l'app non viene toccata.

## Fuori perimetro
Modifiche all'app o al suo README, dominio personalizzato, analytics, moduli di contatto.

# VoltManager: sito ufficiale

Landing page di [VoltManager](https://github.com/Albix4563/VoltManager), l’app per Windows 10 e 11 che gestisce piani energetici e monitoraggio hardware.

Sito statico: HTML, CSS e JavaScript nativi, senza build o dipendenze runtime. La demo simula tre scenari e aggiorna grafico, metriche e piano e non accede al dispositivo. Le animazioni rispettano le preferenze di movimento ridotto.

## Anteprima locale

```sh
python -m http.server 8080
```

Apri <http://localhost:8080>.

## Pubblicazione

Il sito è pubblicato sul [GitHub Pages del repository](https://albix4563.github.io/voltmanager-landing/).

## Download

L’unica chiamata di rete della pagina legge l’ultima release stabile di VoltManager da GitHub. Se i file sono disponibili, i pulsanti puntano direttamente all’installer e allo ZIP portable. Se l’API o un file non sono disponibili, il relativo pulsante apre la pagina dell’ultima release. I dati sono in cache per dieci minuti nella sessione del browser.

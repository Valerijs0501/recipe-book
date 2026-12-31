# Recepšu grāmata

Atver `index.html` pārlūkā, lai lietotu recepšu grāmatu. Receptes glabājas pārlūka krātuvē.

## Automatizētās pārbaudes

```powershell
npm ci
npx playwright install chromium
npm test
```

Ja datorā jau ir Google Chrome, vari izmantot to pēc `npm ci`.

```powershell
$env:RECIPE_BOOK_CHROME_CHANNEL = "chrome"
npm test
```

Testi izmanto izolētas pārlūka sesijas un testa datus. Tie pārbauda rediģēšanu pēc pārlādēšanas, saglabāšanu divās cilnēs, melnraksta atjaunošanu un JSON eksportu un importu.

<!-- Pagaidu izmaiņa GitHub Actions pārbaudei. -->

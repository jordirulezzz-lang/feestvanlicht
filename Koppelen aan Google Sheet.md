# Feest van Licht koppelen aan een Google Sheet

Hiermee worden aanmeldingen én afmeldingen automatisch opgeslagen in een Google Sheet
(jullie gastenlijst voor bij de deur), krijgen mensen automatisch een bevestigingsmail,
en telt de website **live het aantal vrije plekken** mee (omlaag bij aanmelden, omhoog bij
afmelden, en "Uitverkocht" als de zaal vol is). Je hebt hier geen betaalde diensten voor
nodig — alleen een gratis Google-account.

> **Let op:** heb je het script al eerder gekoppeld? Dan moet je het hieronder **vervangen
> door deze nieuwe versie** (er is een kolom *Woonplaats* bijgekomen en het live meetellen
> van plekken). Zie ook *"Het script bijwerken"* onderaan.

---

## Stap 1 — Maak de Google Sheet

1. Ga naar [sheets.new](https://sheets.new) en geef de Sheet een naam, bijv. **Feest van Licht — aanmeldingen**.
2. Hernoem het tabblad (linksonder) naar **Aanmeldingen**.
3. Zet in **rij 1** deze koppen (één per kolom, A t/m I):

   | Tijdstip | Naam | E-mail | Woonplaats | Volwassenen | Kinderen | Reserveringsnummer | Status | Afgemeld op |
   |----------|------|--------|------------|-------------|----------|--------------------|--------|-------------|

   > De volgorde van de kolommen moet exact zo zijn — het script rekent daarop.

---

## Stap 2 — Voeg het script toe

1. In de Sheet: menu **Extensies → Apps Script**.
2. Verwijder de voorbeeldcode en plak onderstaande code erin.
3. Pas eventueel `CAPACITY` aan (standaard **400** plekken).
4. Klik op **Opslaan** (het diskette-icoon).

```javascript
var CAPACITY = 400; // totaal aantal beschikbare plekken in de zaal

// ---- Live aantal vrije plekken (wordt door de website uitgelezen) ----
function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Aanmeldingen') || ss.getSheets()[0];
  var rows = sheet.getDataRange().getValues();
  var taken = 0;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][7]) === 'Afgemeld') continue;   // kolom Status (H) → niet meetellen
    var a = Number(rows[i][4]) || 0;                   // Volwassenen (E)
    var k = Number(rows[i][5]) || 0;                   // Kinderen (F)
    taken += a + k;
  }
  var out = { capacity: CAPACITY, taken: taken, remaining: Math.max(0, CAPACITY - taken) };
  var cb = e && e.parameter && e.parameter.callback;
  if (cb) {
    // JSONP — zo kan de website dit cross-origin inlezen
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Aanmeldingen') || ss.getSheets()[0];
    var data = JSON.parse(e.postData.contents);

    // ----- AFMELDEN -----
    if (data.action === 'cancel') {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        var codeMatch  = String(rows[i][6]).toUpperCase()  === String(data.code).toUpperCase();   // kolom G
        var emailMatch = String(rows[i][2]).toLowerCase() === String(data.email).toLowerCase();   // kolom C
        if (codeMatch && emailMatch && String(rows[i][7]) !== 'Afgemeld') {
          sheet.getRange(i + 1, 8).setValue('Afgemeld');     // kolom Status (H)
          sheet.getRange(i + 1, 9).setValue(new Date());     // kolom Afgemeld op (I)
          try {
            MailApp.sendEmail(data.email, 'Afmelding bevestigd — Feest van Licht',
              'Je aanmelding ' + data.code + ' is geannuleerd en je plek is weer vrij.\n\n' +
              'Bedankt dat je het hebt laten weten!');
          } catch (err) {}
          return json({ result: 'cancelled' });
        }
      }
      return json({ result: 'not_found' });
    }

    // ----- AANMELDEN -----
    sheet.appendRow([ new Date(), data.name, data.email, data.city, data.adults, data.kids, data.code, 'Aangemeld', '' ]);
    try {
      MailApp.sendEmail(data.email, 'Je bent erbij — Feest van Licht',
        'Hoi ' + data.name + ',\n\n' +
        'Je aanmelding voor het kinderconcert Feest van Licht is gelukt!\n\n' +
        'Reserveringsnummer: ' + data.code + '\n' +
        'Woonplaats: ' + data.city + '\n' +
        'Volwassenen: ' + data.adults + '\n' +
        'Kinderen: ' + data.kids + '\n' +
        'Wanneer: zaterdag 31 oktober 2026 — deuren open 18:40, aanvang 19:00\n' +
        'Waar: Elimkerk, Papendrecht\n\n' +
        'Je naam staat op de gastenlijst. Tot dan!\n\n' +
        '(Kun je toch niet komen? Meld je af op de website met je reserveringsnummer.)');
    } catch (err) {}
    return json({ result: 'ok' });

  } finally {
    lock.releaseLock();
  }
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
```

---

## Stap 3 — Publiceren als web-app

1. Klik rechtsboven op **Implementeren → Nieuwe implementatie**.
2. Kies bij type (tandwiel) **Web-app**.
3. Instellingen:
   - **Uitvoeren als:** *Ikzelf*
   - **Wie heeft toegang:** *Iedereen*  ← belangrijk, anders werkt het niet
4. Klik **Implementeren**. Geef Google toestemming als dat gevraagd wordt
   (klik bij de waarschuwing op *Geavanceerd → Ga naar … (onveilig)* → *Toestaan*).
   Dit is normaal: het is jouw eigen script.
5. Kopieer de **web-app-URL** (eindigt op `/exec`).

---

## Stap 4 — Plak de URL in de website

1. Open het bestand **`screens.jsx`**.
2. Zoek bovenin de regel `const SHEET_ENDPOINT = "..."`.
3. Zet je gekopieerde URL ertussen:

   ```js
   const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKf.../exec";
   ```

✅ Deze staat nu al ingevuld met jouw link. Vanaf nu komt elke aanmelding in je Sheet,
krijgen mensen een bevestigingsmail, zet een afmelding de regel op **Afgemeld**, en toont
de website live hoeveel plekken er nog vrij zijn.

> Zolang `SHEET_ENDPOINT` leeg is, draait de site in **demo-modus**: alles werkt visueel,
> maar er wordt niets opgeslagen of gemaild, en het plekkenaantal is een vast voorbeeldgetal.

---

## Het script bijwerken (als je het al eerder had gekoppeld)

Je hoeft **geen nieuwe URL** te maken — je kunt dezelfde `/exec`-link houden:

1. Voeg in je Sheet de kolom **Woonplaats** toe als kolom **D** (schuif de andere kolommen
   één naar rechts, zodat de volgorde uit Stap 1 weer klopt). Heb je nog geen aanmeldingen?
   Dan kun je rij 1 gewoon opnieuw invullen.
2. Vervang in **Extensies → Apps Script** de volledige code door de nieuwe versie hierboven en **Opslaan**.
3. Ga naar **Implementeren → Implementaties beheren**, klik op het potlood ✏️ bij je bestaande
   implementatie, kies bij *Versie* **Nieuwe versie** en klik **Implementeren**.
   De `/exec`-link blijft hetzelfde.

---

## Goed om te weten

- **Live meetellen:** de website telt volwassenen + kinderen van alle rijen die niet op
  *Afgemeld* staan, en trekt dat af van `CAPACITY` (400). Meld iemand zich af, dan komt de
  plek vanzelf weer vrij.
- **Even geduld:** na een aanmelding/afmelding ververst de teller binnen enkele seconden.
  De Sheet kan een paar tellen "achterlopen" — dat is normaal.
- **Geen terugkoppeling naar de bezoeker:** om technische redenen krijgt de website geen
  bevestiging terug van Google ná het versturen. Het bevestigingsscherm verschijnt dus altijd.
  **Controleer daarom de eerste keer je Sheet** om zeker te weten dat de regel erin staat.

---

## Stap 5 — De site online zetten

De website is één map met bestanden. Gratis opties om te publiceren:

- **Netlify** (aanrader) — ga naar [app.netlify.com/drop](https://app.netlify.com/drop) en sleep de
  projectmap erin. Je krijgt direct een link; een eigen domein (bijv. `feestvanlicht.nl`) koppel je later.
- **Vercel** of **GitHub Pages** werken net zo goed.

Vraag het me gerust als je hierbij hulp wilt — ik kan ook een kant-en-klaar, los bestand voor je
exporteren dat je in één keer kunt uploaden.

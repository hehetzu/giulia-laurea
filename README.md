# Regalo Laurea Giulia - Raccolta Quote (GoFundMe-like)

**🌐 VEDI IL SITO LIVE:** [https://hehetzu.github.io/giulia-laurea/](https://hehetzu.github.io/giulia-laurea/)

Questo sito serve per organizzare il regalo di laurea di Giulia (Benelli BN 125). È un'interfaccia tipo crowdfunding ma **senza** raccogliere pagamenti reali: serve a raccogliere le adesioni e le quote promesse su un Google Sheet.

Passaggi rapidi per attivare il collegamento a Google Sheets:

1. Crea un nuovo Google Spreadsheet su Google Drive.
2. Prendi l'ID del foglio (la parte dell'URL tra `/d/` e `/edit`).
3. Crea un nuovo progetto Google Apps Script (https://script.google.com) e incolla il contenuto del file `apps_script.gs` presente in questa cartella.
   - L'ID del foglio è già configurato nel file `apps_script.gs`.
4. Salva e distribuisci il progetto come "Deploy > New deployment" scegliendo **Tipo: Web app**.
   - Esegui l'app come: **Me (il tuo account)**
   - Chi ha accesso: **Anyone** oppure **Anyone, even anonymous** (se vuoi che la pagina pubblica invii senza login)
5. Copia l'URL del Web App fornito dopo il deploy e incollalo nel file `script.js` nella variabile `SCRIPT_URL`.
6. Apri la pagina `index.html` nel browser. Quando un utente invia il form, i dati saranno aggiunti al foglio nella sheet `Responses`.

Note di sicurezza e privacy:
- I dati inviati andranno al Google Sheet impostato; assicurati di rispettare la normativa sulla privacy (GDPR) quando raccogli dati personali.
- Se non vuoi rendere pubblico il Web App, puoi limitarne l'accesso ma dovrai gestire autenticazione diversa.

Esempio di `apps_script.gs` (qui sotto) — incollalo in un progetto Apps Script e imposta `SPREADSHEET_ID`.

---

File: `apps_script.gs`

```javascript
// ID DEL TUO FOGLIO GOOGLE (Già inserito)
const SPREADSHEET_ID = '17lIN9E7Z3ncIusmtdQoSFP0CYYR6-WaC0xAr7ShJMT0';
const SHEET_NAME = 'Responses';

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e, true);
}

function handleRequest(e, isPost = false) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);

    // Se il foglio non esiste, crealo
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(['Nome', 'Quota']);
      sheet.getRange('C2').setValue("Prezzo Totale");
      sheet.getRange('D2').setValue(2000);
      sheet.getRange('C3').setValue("Somma Donazioni");
      sheet.getRange('D3').setFormula('=SUM(B2:B)');
      sheet.getRange('C4').setValue("Risultato");
      sheet.getRange('D4').setFormula('=D2-D3');
      sheet.getRange('E1').setValue("Colori Coriandoli").setFontWeight("bold");
      sheet.getRange('E2:E5').setValues([['#ffc00e'], ['#28a745'], ['#ffffff'], ['#dc3545']]);
    }

    // Imposta la cella del costo (D2) in blu come richiesto
    sheet.getRange('D2').setBackground('#4285f4').setFontColor('#ffffff');

    // Se è una POST (salvataggio dati)
    if (isPost) {
      const body = JSON.parse(e.postData.contents);
      const row = [body.name || '', body.amount || 0];
      sheet.appendRow(row);
      return ContentService.createTextOutput(JSON.stringify({ result: 'success' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Se è una GET (lettura dati)
    let totalAmount = 0;
    let recentDonors = [];
    let donorCount = 0;
    let goalAmount = sheet.getRange('D2').getValue() || 2000;
    let missingAmount = sheet.getRange('D4').getValue();
    if (missingAmount === "" || missingAmount == null) missingAmount = goalAmount;
    
    // Leggi colori
    const colorData = sheet.getRange("E2:E").getValues();
    let confettiColors = colorData.flat().filter(String);
    if (confettiColors.length === 0) confettiColors = ['#ffc00e', '#28a745', '#ffffff', '#dc3545'];

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const data = sheet.getRange("A2:B" + lastRow).getValues();
      donorCount = data.filter(row => row[0] !== '').length;
      data.forEach(row => { totalAmount += parseFloat(row[1]) || 0; });
    }
    
    // Privacy: Non restituiamo la lista dei donatori al sito
    recentDonors = [];

    const responseData = {
      result: 'success',
      data: { totalAmount, donorCount, recentDonors, missingAmount, goalAmount, confettiColors }
    };

    return ContentService
      .createTextOutput(JSON.stringify(responseData))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
```

---

Se vuoi, posso:
- generare automaticamente un foglio di esempio e lo script con l'ID precompilato (ma per questo ti serve fornire l'ID dello Spreadsheet),
- oppure aggiornare `index.html` per precompilare il `SCRIPT_URL` se mi dai l'URL del Web App.

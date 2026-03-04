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
      sheet.appendRow(['Nome', 'Quota', 'Metodo Pagamento']);
      // Riepilogo spostato nelle colonne E ed F
      sheet.getRange('E2').setValue("Prezzo Totale");
      sheet.getRange('F2').setValue(2000);
      sheet.getRange('E3').setValue("Somma Donazioni");
      sheet.getRange('F3').setFormula('=SUM(B2:B)');
      sheet.getRange('E4').setValue("Risultato");
      sheet.getRange('F4').setFormula('=F2-F3');
      // Colori coriandoli spostati nella colonna G
      sheet.getRange('G1').setValue("Colori Coriandoli").setFontWeight("bold");
      sheet.getRange('G2:G5').setValues([['#ffc00e'], ['#28a745'], ['#ffffff'], ['#dc3545']]);
    }

    // Imposta la cella del costo (F2) in blu
    sheet.getRange('F2').setBackground('#4285f4').setFontColor('#ffffff');

    // Se è una POST (salvataggio dati)
    if (isPost) {
      const body = JSON.parse(e.postData.contents);
      const row = [body.name || '', body.amount || 0, body.paymentMethod || ''];
      sheet.appendRow(row);
      return ContentService.createTextOutput(JSON.stringify({ result: 'success' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Se è una GET (lettura dati)
    let recentDonors = [];
    let donorCount = 0;

    // Leggi i valori di riepilogo direttamente dal foglio per massima coerenza
    const goalAmount = sheet.getRange('F2').getValue() || 2000;
    const totalAmount = sheet.getRange('F3').getValue() || 0;
    let missingAmount = sheet.getRange('F4').getValue();
    
    // Se il valore mancante non è calcolabile (es. foglio vuoto), calcolalo qui
    if (missingAmount === "" || missingAmount == null) {
      missingAmount = Math.max(0, goalAmount - totalAmount);
    }
    
    // Leggi colori
    const colorData = sheet.getRange("G2:G").getValues();
    let confettiColors = colorData.flat().filter(String);
    if (confettiColors.length === 0) confettiColors = ['#ffc00e', '#28a745', '#ffffff', '#dc3545'];

    // Calcola il numero di donatori contando le righe con un nome nella colonna A
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const data = sheet.getRange("A2:A" + lastRow).getValues();
      donorCount = data.filter(row => row[0] && row[0] !== '').length;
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

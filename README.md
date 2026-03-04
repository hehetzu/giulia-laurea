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

Se vuoi, posso:
- generare automaticamente un foglio di esempio e lo script con l'ID precompilato (ma per questo ti serve fornire l'ID dello Spreadsheet),
- oppure aggiornare `index.html` per precompilare il `SCRIPT_URL` se mi dai l'URL del Web App.

import requests
import json
import time

# URL dello script (preso dal tuo script.js)
SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybNiMXM5aJPqRP6SlEIgcKJS2nY67nM2k1sTrVzaZHC9_x8cXpwcdBuorzywQhnC4/exec'

def test_get(fase):
    print(f"\n--- {fase}: TEST GET (Lettura Dati) ---")
    response = None
    try:
        response = requests.get(SCRIPT_URL)
        response.raise_for_status() # Controlla se la richiesta è andata a buon fine (codice 200)
        data = response.json()
        
        print(f"Status Code: {response.status_code}")
        if data.get('result') == 'success':
            dati = data.get('data', {})
            print(f"Totale raccolto: € {dati.get('totalAmount')}")
            print(f"Numero donatori: {dati.get('donorCount')}")
            print(f"Mancano: € {dati.get('missingAmount')}")
        else:
            print("Errore nella risposta logica:", data)
            
    except Exception as e:
        print(f"Errore durante la GET: {e}")
        if response:
            print("Contenuto risposta:", response.text)

def test_post():
    print("\n--- TEST POST (Invio Partecipazione) ---")
    payload = {
        "name": "Test Python",
        "amount": 10.50
    }
    response = None
    
    try:
        # Inviamo i dati come JSON. La libreria requests gestisce automaticamente i redirect di Google.
        response = requests.post(SCRIPT_URL, json=payload)
        response.raise_for_status()
        
        data = response.json()
        print(f"Status Code: {response.status_code}")
        print("Risposta invio:", json.dumps(data, indent=2))
            
    except Exception as e:
        print(f"Errore durante la POST: {e}")
        if response:
            print("Contenuto risposta errore:", response.text)

if __name__ == "__main__":
    # 1. Leggiamo la situazione attuale
    test_get("PRIMA")
    # 2. Inviamo un dato di prova
    test_post()
    
    print("\nAttendo 2 secondi per l'aggiornamento...")
    time.sleep(2)
    
    # 3. Rileggiamo per vedere se è cambiato
    test_get("DOPO")
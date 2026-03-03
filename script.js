document.addEventListener('DOMContentLoaded', () => {
    // --- CONFIGURAZIONE ---
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybNiMXM5aJPqRP6SlEIgcKJS2nY67nM2k1sTrVzaZHC9_x8cXpwcdBuorzywQhnC4/exec';
    const POLLING_INTERVAL_MS = 5000; // Intervallo per aggiornare i dati dal server (in ms)
    const CONFETTI_DURATION_MS = 3000; // Durata dell'effetto coriandoli (in ms)

    // --- STATO APPLICAZIONE ---
    let AppGoalAmount = 2000; // Valore di default, verrà aggiornato dal server
    let goalReached = false; // Flag per sparare i coriandoli solo una volta
    let confettiColors = ['#ffc00e', '#28a745', '#ffffff', '#dc3545']; // Colori di default

    // --- ELEMENTI DEL DOM ---
    const currentAmountEl = document.getElementById('current-amount');
    const progressBarEl = document.getElementById('progress-bar');
    const missingAmountEl = document.getElementById('missing-amount');
    const donorCountEl = document.getElementById('donor-count');
    const copyrightYearEl = document.getElementById('copyright-year');
    const form = document.getElementById('censusForm');
    const goalTextEl = document.getElementById('goal-text');
    const modalEl = document.getElementById('censusModal');
    const modal = new bootstrap.Modal(modalEl);
    const progressIconEl = document.getElementById('progress-icon');

    /**
     * Recupera i dati aggiornati dal server (Google Apps Script) e aggiorna la UI.
     */
    const fetchData = async () => {
        try {
            const res = await fetch(SCRIPT_URL);
            if (!res.ok) {
                console.error('Errore nel recuperare i dati dal server:', res.status);
                return;
            }
            
            const responseData = await res.json();
            if (responseData.result === 'success') {
                const { totalAmount, donorCount, recentDonors, missingAmount, goalAmount, confettiColors: serverColors } = responseData.data;
                
                AppGoalAmount = goalAmount || AppGoalAmount;
                
                if (serverColors && serverColors.length > 0) {
                    confettiColors = serverColors;
                }
                goalTextEl.innerText = `su € ${AppGoalAmount.toLocaleString('it-IT')}`;
                updateProgress(totalAmount, donorCount, missingAmount, AppGoalAmount);
            }
        } catch (error) {
            console.error("Errore aggiornamento dati:", error);
        }
    };

    /**
     * Inizializza l'applicazione: carica i dati iniziali e imposta il polling.
     */
    const initializeApp = async () => {
        if (SCRIPT_URL === 'PASTE_YOUR_APPS_SCRIPT_URL_HERE') {
            console.warn("Ricorda di impostare SCRIPT_URL in assets/js/script.js");
            return;
        }

        // Caricamento iniziale
        await fetchData();

        // Polling: controlla aggiornamenti a intervalli regolari
        setInterval(fetchData, POLLING_INTERVAL_MS);
    };

    /**
     * Gestisce l'invio del form di partecipazione.
     * @param {Event} e - L'evento di submit del form.
     */
    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const submitBtn = e.submitter;
        const originalBtnText = submitBtn.innerHTML;

        const payload = {
            name: document.getElementById('participantName').value.trim(),
            amount: parseFloat(document.getElementById('pledgeAmount').value) || 0,
        };

        if (!payload.name || !payload.amount || payload.amount <= 0) {
            alert('Per favore inserisci il tuo nome e una quota valida.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Invio...';

        try {
            // Google Apps Script richiede 'no-cors' per POST da client, impedendo di leggere la risposta.
            // L'aggiornamento della UI è quindi "ottimistico".
            await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload),
            });

            // Aggiornamento ottimistico della UI
            const currentTotal = (parseFloat(currentAmountEl.innerText.replace(/\./g, '').replace(',', '.')) || 0) + payload.amount;
            const newDonorCount = (parseInt(donorCountEl.innerText) || 0) + 1;
            updateProgress(currentTotal, newDonorCount, null, AppGoalAmount); // L'importo mancante qui sarà calcolato in modo ottimistico sul client

            modal.hide();
            form.reset();
            alert('Registrazione inviata con successo. Grazie!');

        } catch (err) {
            console.error('Errore durante l\'invio:', err);
            alert('Si è verificato un errore. I dati non sono stati salvati. Riprova più tardi.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        }
    };

    /**
     * Aggiorna gli elementi della UI con i dati più recenti (importo, progress bar, contatori).
     * @param {number} amount - L'importo totale raccolto.
     * @param {number} count - Il numero totale di partecipanti.
     * @param {number|null} serverMissingAmount - L'importo mancante calcolato dal server (può essere null).
     * @param {number} goal - L'obiettivo della raccolta fondi.
     */
    const updateProgress = (amount, count, serverMissingAmount = null, goal = AppGoalAmount) => {
        currentAmountEl.innerText = amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        donorCountEl.innerText = count;
        
        // Calcolo mancante
        const missing = serverMissingAmount !== null ? serverMissingAmount : Math.max(0, goal - amount);
        if (missingAmountEl) {
            missingAmountEl.innerText = missing.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }

        const percentage = Math.min((amount / goal) * 100, 100);
        progressBarEl.style.width = `${percentage}%`;
        progressBarEl.innerText = `${Math.round(percentage)}%`;
        progressBarEl.setAttribute('aria-valuenow', percentage);

        // Aggiorna la posizione dell'icona della moto
        if (progressIconEl) {
            progressIconEl.style.left = `${percentage}%`;
        }

        // Controlla se l'obiettivo è stato raggiunto per la prima volta
        if (amount >= goal && !goalReached) {
            goalReached = true;
            triggerConfetti();
            progressBarEl.classList.add('bg-warning'); // Cambia colore per festeggiare
            // Fa fare un'impennata all'icona della moto!
            if (progressIconEl) {
                progressIconEl.classList.add('wheelie');
            }
        }
    };

    /**
     * Avvia l'animazione dei coriandoli.
     */
    const triggerConfetti = () => {
        const duration = CONFETTI_DURATION_MS;
        const animationEnd = Date.now() + duration;

        (function frame() {
            // Lancia i coriandoli da entrambi i lati
            confetti({
                particleCount: 3, angle: 60, spread: 55, origin: { x: 0 },
                colors: confettiColors
            });
            confetti({
                particleCount: 3, angle: 120, spread: 55, origin: { x: 1 },
                colors: confettiColors
            });

            if (Date.now() < animationEnd) {
                requestAnimationFrame(frame);
            }
        }());
        console.log("Obiettivo raggiunto! Coriandoli!");
    };

    /**
     * Imposta l'anno corrente nel footer.
     */
    const updateCopyrightYear = () => {
        if (copyrightYearEl) copyrightYearEl.innerText = new Date().getFullYear();
    };

    // --- LIGHTBOX ---
    const lightboxModalEl = document.getElementById('lightboxModal');
    if (lightboxModalEl) {
        lightboxModalEl.addEventListener('show.bs.modal', event => {
            const triggerElement = event.relatedTarget;
            const imageUrl = triggerElement.getAttribute('src');
            const modalImage = document.getElementById('lightboxImage');
            if (modalImage) modalImage.src = imageUrl;
        });
    }

    // --- INIZIALIZZAZIONE ---
    updateCopyrightYear();
    initializeApp();
    form.addEventListener('submit', handleFormSubmit);
});
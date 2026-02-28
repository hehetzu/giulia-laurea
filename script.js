document.addEventListener('DOMContentLoaded', () => {
    // --- CONFIGURAZIONE ---
    // Inserire qui l'URL del Web App Apps Script (vedi README.md)
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybNiMXM5aJPqRP6SlEIgcKJS2nY67nM2k1sTrVzaZHC9_x8cXpwcdBuorzywQhnC4/exec';
    let AppGoalAmount = 2000; // Valore di default, verrà aggiornato dal server
    let goalReached = false; // Flag per sparare i coriandoli solo una volta
    let confettiColors = ['#ffc00e', '#28a745', '#ffffff', '#dc3545']; // Colori di default
    // --- ELEMENTI DEL DOM ---
    const currentAmountEl = document.getElementById('current-amount');
    const progressBarEl = document.getElementById('progress-bar');
    const missingAmountEl = document.getElementById('missing-amount');
    const missingAmountMainEl = document.getElementById('missing-amount-main');
    const donorCountEl = document.getElementById('donor-count');
    const copyrightYearEl = document.getElementById('copyright-year');
    const form = document.getElementById('censusForm');
    const goalTextEl = document.getElementById('goal-text');
    const modalEl = document.getElementById('censusModal');
    const modal = new bootstrap.Modal(modalEl);
    const progressIconEl = document.getElementById('progress-icon');

    /**
     * Recupera i dati aggiornati dal server.
     */
    const fetchData = async () => {
        try {
            const res = await fetch(SCRIPT_URL);
            if (!res.ok) return; // Silenzioso in caso di errore temporaneo
            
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
     * Inizializza l'applicazione.
     */
    const initializeApp = async () => {
        if (SCRIPT_URL === 'PASTE_YOUR_APPS_SCRIPT_URL_HERE') {
            console.warn("Ricorda di impostare SCRIPT_URL in assets/js/script.js");
            return;
        }

        // Caricamento iniziale
        await fetchData();

        // Polling: controlla aggiornamenti ogni 5 secondi
        setInterval(fetchData, 5000);
    };

    /**
     * Gestisce l'invio del form di registrazione.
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
     * Aggiorna la barra di progresso e i contatori.
     */
    const updateProgress = (amount, count, serverMissingAmount = null, goal = AppGoalAmount) => {
        currentAmountEl.innerText = amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        donorCountEl.innerText = count;
        
        // Calcolo mancante
        const missing = serverMissingAmount !== null ? serverMissingAmount : Math.max(0, goal - amount);
        if (missingAmountEl) {
            missingAmountEl.innerText = missing.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        if (missingAmountMainEl) {
            missingAmountMainEl.innerText = missing.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
        const duration = 3 * 1000;
        const end = Date.now() + duration;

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

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
        console.log("Obiettivo raggiunto! Coriandoli!");
    };

    /**
     * Esegue l'escape di stringhe HTML per prevenire XSS.
     */
    const escapeHtml = (unsafe) => {
        return unsafe
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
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
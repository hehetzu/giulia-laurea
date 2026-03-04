document.addEventListener('DOMContentLoaded', () => {
    // --- CONFIGURAZIONE ---
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwzQ6goWUlKub5pH48rNH9EFGg241842xSbH_ygzMd012lRl0Q-Yu9BJ9Ekq6Y7uUU/exec';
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
    const modalStep1 = document.getElementById('modalStep1');
    const modalStep2 = document.getElementById('modalStep2');
    const goToStep2Btn = document.getElementById('goToStep2');
    const backToStep1Btn = document.getElementById('backToStep1');
    const participantNameInput = document.getElementById('participantName');
    const pledgeAmountInput = document.getElementById('pledgeAmount');
    const paymentQrModalEl = document.getElementById('paymentQrModal');
    const paymentQrModal = new bootstrap.Modal(paymentQrModalEl);
    const paymentQrImage = document.getElementById('paymentQrImage');
    const paymentQrTitle = document.getElementById('paymentQrTitle');
    const qrCausaleText = document.getElementById('qrCausaleText');
    const paypalDisclaimer = document.getElementById('paypalDisclaimer');
    const paymentTextModalEl = document.getElementById('paymentTextModal');
    const paymentTextModal = new bootstrap.Modal(paymentTextModalEl);
    const paymentTextTitle = document.getElementById('paymentTextTitle');
    const paymentTextLabel = document.getElementById('paymentTextLabel');
    const paymentTextValue = document.getElementById('paymentTextValue');
    const copyTextBtn = document.getElementById('copyTextBtn');
    const paymentExtraInfo = document.getElementById('paymentExtraInfo');
    const paymentExtraValue = document.getElementById('paymentExtraValue');
    const copyExtraBtn = document.getElementById('copyExtraBtn');
    const bonificoDisclaimer = document.getElementById('bonificoDisclaimer');
    const bancomatPayDisclaimer = document.getElementById('bancomatPayDisclaimer');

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
     * Gestisce la navigazione tra gli step del modale.
     */
    const setupModalNavigation = () => {
        if (goToStep2Btn) {
            goToStep2Btn.addEventListener('click', () => {
                const name = participantNameInput.value.trim();
                const amount = parseFloat(pledgeAmountInput.value);

                if (!name || !amount || amount <= 0) {
                    alert('Per favore inserisci il tuo nome e una quota valida per continuare.');
                    return;
                }
                modalStep1.classList.add('d-none');
                modalStep2.classList.remove('d-none');
            });
        }

        if (backToStep1Btn) {
            backToStep1Btn.addEventListener('click', () => {
                modalStep2.classList.add('d-none');
                modalStep1.classList.remove('d-none');
            });
        }

        modalEl.addEventListener('hidden.bs.modal', () => {
            form.reset();
            modalStep2.classList.add('d-none');
            modalStep1.classList.remove('d-none');
        });
    };

    /**
     * Configura i pulsanti per copiare il testo.
     */
    const setupCopyButtons = () => {
        const handleCopy = (btn, input) => {
            if (!btn || !input) return;
            btn.addEventListener('click', () => {
                input.select();
                input.setSelectionRange(0, 99999); // Per mobile
                navigator.clipboard.writeText(input.value).then(() => {
                    const originalHtml = btn.innerHTML;
                    btn.innerHTML = '<i class="fas fa-check"></i> Copiato!';
                    btn.classList.remove('btn-outline-secondary');
                    btn.classList.add('btn-success');
                    setTimeout(() => {
                        btn.innerHTML = originalHtml;
                        btn.classList.remove('btn-success');
                        btn.classList.add('btn-outline-secondary');
                    }, 2000);
                });
            });
        };
        handleCopy(copyTextBtn, paymentTextValue);
        handleCopy(copyExtraBtn, paymentExtraValue);
    };

    /**
     * Gestisce l'invio del form di partecipazione.
     * @param {Event} e - L'evento di submit del form.
     */
    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const submitBtn = e.submitter;
        const originalBtnText = submitBtn.innerHTML;        const payload = {
            name: participantNameInput.value.trim(),
            amount: parseFloat(pledgeAmountInput.value) || 0,
            paymentMethod: document.querySelector('input[name="paymentMethod"]:checked')?.value || 'Non specificato'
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

            // Mostra istruzioni di pagamento in base alla scelta
            switch(payload.paymentMethod) {
                case 'Satispay':
                    paypalDisclaimer.classList.add('d-none');
                    if (qrCausaleText) qrCausaleText.innerText = `Regalo Giulia - ${payload.name}`;
                    paymentQrTitle.innerText = 'Paga con Satispay';
                    paymentQrImage.src = 'foto/saty.jpg';
                    paymentQrModal.show();
                    break;
                case 'PayPal':
                    paypalDisclaimer.classList.remove('d-none');
                    if (qrCausaleText) qrCausaleText.innerText = `Regalo Giulia - ${payload.name}`;
                    paymentQrTitle.innerText = 'Paga con PayPal';
                    paymentQrImage.src = 'foto/paypal.jpg';
                    paymentQrModal.show();
                    break;
                case 'Bonifico':
                    bonificoDisclaimer.classList.remove('d-none');
                    if (bancomatPayDisclaimer) bancomatPayDisclaimer.classList.add('d-none');
                    paymentTextTitle.innerText = 'Bonifico Bancario';
                    paymentTextLabel.innerText = 'IBAN';
                    paymentTextValue.value = 'IT14D0306931081100000062134';
                    paymentExtraInfo.classList.remove('d-none');
                    paymentExtraValue.value = `Regalo Giulia - ${payload.name}`;
                    paymentTextModal.show();
                    break;
                case 'Bancomat Pay':
                    if (bonificoDisclaimer) bonificoDisclaimer.classList.add('d-none');
                    if (bancomatPayDisclaimer) {
                        if (payload.amount > 50) {
                            bancomatPayDisclaimer.classList.remove('d-none');
                        } else {
                            bancomatPayDisclaimer.classList.add('d-none');
                        }
                    }
                    paymentTextTitle.innerText = 'Bancomat Pay';
                    paymentTextLabel.innerText = 'Numero di Telefono';
                    paymentTextValue.value = '3337720488';
                    paymentExtraInfo.classList.remove('d-none');
                    paymentExtraValue.value = `Regalo Giulia - ${payload.name}`;
                    paymentTextModal.show();
                    break;
                case 'Contanti':
                    alert(`Grazie per la tua partecipazione di €${payload.amount.toLocaleString('it-IT', {minimumFractionDigits: 2})}!\n\nCi accorderemo di persona per la consegna. Grazie!`);
                    break;
                default:
                    alert(`Grazie per la tua partecipazione di €${payload.amount.toLocaleString('it-IT', {minimumFractionDigits: 2})}! La tua scelta è stata registrata.`);
            }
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
    setupModalNavigation();
    setupCopyButtons();
    form.addEventListener('submit', handleFormSubmit);
});
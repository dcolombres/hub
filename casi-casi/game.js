// Game Constants and State
const CATEGORIES = ["Geografia", "Historia", "Ciencia", "Cultura Pop", "Deporte", "Naturaleza"];
const COLORS = ["#3525cd", "#fea619", "#ec4899", "#22c55e"];
const STORAGE_KEY = "casi_casi_db";
const HIGHSCORES_KEY = "casi_casi_scores";

// Fallback Initial Database (to avoid CORS issues on file://)
const INITIAL_DB = {
    "preguntas": [
        { "id": 1, "categoria": "Ciencia", "tipo": "Aproximacion", "texto": "¿Cuántos litros de agua tiene una piscina olímpica?", "respuesta": 2500000, "tolerancia": 100000, "informacion": "Una piscina olímpica tiene aproximadamente 2.5 millones de litros de agua." },
        { "id": 2, "categoria": "Deporte", "tipo": "Aproximacion", "texto": "¿Cuántos metros de largo tiene una cancha de fútbol profesional?", "respuesta": 100, "tolerancia": 10, "informacion": "Mide entre 90 y 120 metros de largo." },
        { "id": 3, "categoria": "Cultura Pop", "tipo": "Aproximacion", "texto": "¿Cuántas ventanas tiene el Empire State Building?", "respuesta": 6514, "tolerancia": 500, "informacion": "El edificio tiene 6,514 ventanas." },
        { "id": 10, "categoria": "Geografia", "tipo": "Aproximacion", "texto": "¿Cuál es la altura del Monte Everest en metros?", "respuesta": 8848, "tolerancia": 50, "informacion": "Su altura oficial es de 8,848.86 metros." },
        { "id": 12, "categoria": "Historia", "tipo": "Aproximacion", "texto": "¿En qué año llegó el hombre a la Luna?", "respuesta": 1969, "tolerancia": 0, "informacion": "Neil Armstrong caminó sobre la luna el 20 de julio de 1969." },
        { "id": 14, "categoria": "Naturaleza", "tipo": "Aproximacion", "texto": "¿Cuántos días dura el embarazo de un elefante africano?", "respuesta": 660, "tolerancia": 30, "informacion": "Dura aproximadamente 22 meses." }
    ]
};

let db = { preguntas: [] };
let dbReady = false;
window.currentInput = '';
let gameState = {
    players: [],
    currentPlayerIndex: 0,
    isGameOver: false,
    activeChallenge: null,
    questionPool: [],
    currentQuestionIndex: 0,
    gameMode: 'fixed-10', // 'fixed-10', 'collector', 'plusminus'
    attemptsLeft: 0,
    startTime: 0,
    collectorQuestions: 0
};

// DOM Elements
const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');
const numPlayersSelect = document.getElementById('num-players');
const gameModeSelect = document.getElementById('game-mode');
const playerNamesContainer = document.getElementById('player-names-container');
const startBtn = document.getElementById('start-game-btn');
const scoreboardBody = document.getElementById('scoreboard-body');
const activePlayerNameEl = document.getElementById('active-player-name');
const nextQuestionBtn = document.getElementById('next-question-btn');

const modal = document.getElementById('challenge-modal');
const modalCat = document.getElementById('modal-category');
const modalType = document.getElementById('modal-type');
const modalQ = document.getElementById('modal-question');
const inputContainer = document.getElementById('challenge-input-container');
const submitBtn = document.getElementById('submit-answer-btn');
const closeBtn = document.getElementById('close-modal-btn');
const feedback = document.getElementById('challenge-feedback');

// Keyboard Support
window.addEventListener('keydown', (e) => {
    if (modal && modal.style.display === 'flex') {
        if (e.key >= '0' && e.key <= '9') {
            pressKey(e.key);
        } else if (e.key === 'Backspace') {
            pressKey('DEL');
        } else if (e.key === 'Escape') {
            if (!closeBtn.classList.contains('hidden')) closeBtn.click();
        } else if (e.key === 'Enter') {
            if (!submitBtn.classList.contains('hidden')) {
                submitBtn.click();
            } else if (!closeBtn.classList.contains('hidden')) {
                closeBtn.click();
            }
        }
    } else if (gameScreen && !gameScreen.classList.contains('hidden') && e.key === 'Enter') {
        // If modal is closed but we are on game screen, Enter can trigger next question
        if (!nextQuestionBtn.disabled) nextQuestionBtn.click();
    }
});

// Initialization
window.onload = async () => {
    setupHeaderActions();
    updatePlayerInputs();
    renderCategoryReferences();
    if (startBtn) startBtn.disabled = true;
    await loadDatabase();
    dbReady = true;
    if (startBtn) startBtn.disabled = false;
    checkExistingGame();
};

function saveGameState() {
    localStorage.setItem('casi_casi_gamestate', JSON.stringify(gameState));
}

function checkExistingGame() {
    const saved = localStorage.getItem('casi_casi_gamestate');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            if (data && data.players && data.players.length > 0 && !data.isGameOver) {
                if (confirm("Se ha encontrado una partida en curso. ¿Deseas continuarla?")) {
                    gameState = data;
                    renderGame();
                } else {
                    localStorage.removeItem('casi_casi_gamestate');
                }
            }
        } catch (e) {
            console.error("Error parsing saved game state", e);
            localStorage.removeItem('casi_casi_gamestate');
        }
    }
}

function setupHeaderActions() {
    const fsBtn = document.getElementById('toggle-fullscreen');
    const helpBtn = document.getElementById('toggle-help');
    const scoreBtn = document.getElementById('toggle-scores');

    if (scoreBtn) {
        scoreBtn.onclick = () => {
            document.getElementById('scores-modal').style.display = 'flex';
            showScoreTab('fixed-10');
        };
    }

    if (helpBtn) {
        helpBtn.onclick = () => {
            document.getElementById('help-modal').style.display = 'flex';
        };
    }

    if (fsBtn) {
        fsBtn.onclick = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                    console.error(`Error attempting to enable full-screen mode: ${err.message}`);
                });
                fsBtn.textContent = "📺"; // Or an exit icon
            } else {
                document.exitFullscreen();
                fsBtn.textContent = "📺";
            }
        };
    }
}

function renderCategoryReferences() {
    const container = document.getElementById('category-references');
    if (!container) return;

    CATEGORIES.forEach(cat => {
        const catSlug = cat.toLowerCase().replace(' ', '-');
        const color = CATEGORY_COLORS[cat];
        const icon = CATEGORY_ICONS[cat];

        const refEl = document.createElement('div');
        refEl.className = 'category-reference-item';
        refEl.style.backgroundColor = color;
        refEl.style.borderColor = color; // Use color for border too
        refEl.innerHTML = `<span class="category-reference-icon">${icon}</span>`;
        refEl.title = cat; // Tooltip for category name
        container.appendChild(refEl);
    });
}

async function loadDatabase() {
    if (typeof CasiCasiUtils !== 'undefined') {
        const loaded = await CasiCasiUtils.loadDB();
        if (loaded && Array.isArray(loaded.preguntas) && loaded.preguntas.length) {
            db = loaded;
            return;
        }
    }
    const localData = localStorage.getItem(STORAGE_KEY);
    if (localData) {
        try {
            db = JSON.parse(localData);
            console.log('DB cargada desde localStorage (fallback)');
            return;
        } catch (e) { /* fall through */ }
    }
    if (window.casiCasiDB && Array.isArray(window.casiCasiDB.preguntas)) {
        db = window.casiCasiDB;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        console.log('DB cargada desde db.js (fallback)');
        return;
    }
    console.warn('Usando INITIAL_DB embebida.');
    db = INITIAL_DB;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getHighScores() {
    if (typeof CasiCasiUtils !== 'undefined') {
        return CasiCasiUtils.loadScores();
    }
    const scores = localStorage.getItem(HIGHSCORES_KEY);
    return scores ? JSON.parse(scores) : { 'fixed-10': [], 'collector': [], 'plusminus': [] };
}

async function saveHighScore(mode, record) {
    const allScores = getHighScores();
    if (!allScores[mode]) allScores[mode] = [];
    allScores[mode].push(record);

    if (typeof CasiCasiUtils !== 'undefined') {
        const cleaned = CasiCasiUtils.mergeScores(allScores, CasiCasiUtils.emptyScores());
        const result = await CasiCasiUtils.saveScores(cleaned, { syncFile: true, downloadFallback: false });
        if (result === 'written') {
            console.log('[CC] records.js sincronizado al pendrive.');
        } else {
            console.info('[CC] Ranking en localStorage. Vinculá la carpeta desde Admin para persistir en el USB.');
        }
        return;
    }

    if (mode === 'collector') {
        allScores[mode].sort((a, b) => {
            if (a.questions !== b.questions) return a.questions - b.questions;
            return a.time - b.time;
        });
    } else {
        allScores[mode].sort((a, b) => b.score - a.score);
    }
    allScores[mode] = allScores[mode].slice(0, 5);
    localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(allScores));
    syncRecordsJS(allScores);
}

async function syncRecordsJS(scores) {
    if (typeof CasiCasiUtils !== 'undefined') {
        return CasiCasiUtils.syncRecordsToPendrive(scores, { downloadFallback: false });
    }
    const jsContent = 'window.casiCasiRecords = ' + JSON.stringify(scores, null, 4) + ';\n';
    if (typeof writeRelativeFile === 'function') {
        const success = await writeRelativeFile('records.js', jsContent);
        if (success) {
            console.log('records.js auto-guardado con éxito.');
            return 'written';
        }
    }
    return 'cached';
}

window.showScoreTab = (mode) => {
    // Update active tab
    document.querySelectorAll('.btn-tab').forEach(btn => {
        btn.classList.remove('active');
        const label = btn.textContent.toLowerCase();
        if (mode === 'fixed-10' && label.includes('carrera')) btn.classList.add('active');
        if (mode === 'collector' && label.includes('colección')) btn.classList.add('active');
        if (mode === 'plusminus' && label.includes('minus')) btn.classList.add('active');
    });

    const scores = getHighScores()[mode] || [];
    const list = document.getElementById('scores-list');
    list.innerHTML = '';

    if (scores.length === 0) {
        list.innerHTML = `
            <div style="text-align: center; opacity: 0.7; padding: 2rem; background: white; border-radius: 10px; border: var(--border-width) solid var(--ink); box-shadow: var(--shadow-sm);">
                <p style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.5rem;">¡Aún no hay récords en esta modalidad!</p>
                <p style="font-size: 0.9rem;">Sé el primero en dejar tu huella en el Salón de la Fama.</p>
            </div>
        `;
        return;
    }

    scores.forEach((s, i) => {
        const item = document.createElement('div');
        item.className = 'score-item';
        
        let rankContent = "";
        let rankClass = "";
        
        if (i === 0) {
            rankContent = "🥇";
            rankClass = "rank-gold";
        } else if (i === 1) {
            rankContent = "🥈";
            rankClass = "rank-silver";
        } else if (i === 2) {
            rankContent = "🥉";
            rankClass = "rank-bronze";
        } else {
            rankContent = `#${i + 1}`;
            rankClass = "rank-normal";
        }

        const modeIcon = {
            'fixed-10': '🏁',
            'collector': '💎',
            'plusminus': '🎲'
        }[mode];

        let valDisplay = "";
        if (mode === 'collector') {
            valDisplay = `<span class="score-value-main">${s.questions} preg.</span> <span class="score-value-sub">en ${s.time}s</span>`;
        } else {
            valDisplay = `<span class="score-value-main">${s.score} pts</span>`;
        }

        const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
        item.innerHTML = `
            <div class="score-rank-container ${rankClass}">
                <span class="score-rank-emoji">${rankContent}</span>
            </div>
            <div class="score-details">
                <div class="score-player-info">
                    <span class="score-mode-icon">${modeIcon}</span>
                    <span class="score-player-name">${esc(s.name)}</span>
                </div>
                <div class="score-meta">
                    <span class="score-date">📅 ${esc(s.date || "")}</span>
                </div>
            </div>
            <div class="score-value-container">
                ${valDisplay}
            </div>
        `;
        list.appendChild(item);
    });
};

// Add event listener for "Ver Récords" button in final results modal
document.addEventListener('DOMContentLoaded', () => {
    const viewRecordsBtn = document.getElementById('view-records-from-results');
    if (viewRecordsBtn) {
        viewRecordsBtn.onclick = () => {
            document.getElementById('results-modal').style.display = 'none';
            document.getElementById('scores-modal').style.display = 'flex';
            showScoreTab('fixed-10'); // Default to 'Carrera' tab
        };
    }
});
// --- End High Scores Logic ---
// --- High Scores Logic ---
numPlayersSelect.onchange = updatePlayerInputs;

function updatePlayerInputs() {
    const n = parseInt(numPlayersSelect.value);
    playerNamesContainer.innerHTML = '';
    for (let i = 0; i < n; i++) {
        const div = document.createElement('div');
        div.innerHTML = `
            <label>Jugador ${i + 1}:</label>
            <input type="text" id="p-name-${i}" value="Jugador ${i + 1}">
        `;
        playerNamesContainer.appendChild(div);
    }
}

function generateQuestionPool(size = 10) {
    const usedIds = new Set();
    const pool = [];
    const pickUnique = (list) => {
        const available = list.filter(q => q && !usedIds.has(q.id));
        if (!available.length) return null;
        const q = available[Math.floor(Math.random() * available.length)];
        usedIds.add(q.id);
        return q;
    };

    const shuffledCategories = [...CATEGORIES].sort(() => Math.random() - 0.5);
    shuffledCategories.forEach(cat => {
        if (pool.length >= size) return;
        const q = pickUnique(db.preguntas.filter(x => x.categoria === cat));
        if (q) pool.push(q);
    });

    while (pool.length < size) {
        const q = pickUnique(db.preguntas);
        if (!q) break;
        pool.push(q);
    }

    return pool.sort(() => Math.random() - 0.5);
}

startBtn.onclick = () => {
    if (!dbReady || !db.preguntas || db.preguntas.length === 0) {
        alert('La base de preguntas todavía se está cargando. Probá de nuevo en un momento.');
        return;
    }
    const n = parseInt(numPlayersSelect.value);
    gameState.players = [];
    for (let i = 0; i < n; i++) {
        gameState.players.push({
            name: document.getElementById(`p-name-${i}`).value || `Jugador ${i+1}`,
            cards: [],
            color: COLORS[i],
            score: 0,          // Track points
            questionsAnswered: 0  // Questions answered by THIS player
        });
    }
    gameState.currentPlayerIndex = 0;
    gameState.isGameOver = false;
    gameState.currentQuestionIndex = 0;
    gameState.gameMode = gameModeSelect.value;
    gameState.startTime = Date.now();
    gameState.collectorQuestions = 0; // keep for legacy compat
    
    if (gameState.gameMode === 'fixed-10' || gameState.gameMode === 'plusminus') {
        gameState.questionPool = generateQuestionPool();
    } else {
        gameState.questionPool = [];
    }
    
    renderGame();
};

// Rendering Functions
function renderGame() {
    setupScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    updateScoreboard();
    updateTurnUI();
    saveGameState();
}

function updateScoreboard() {
    scoreboardBody.innerHTML = '';
    gameState.players.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 700; color: ${p.color}">${p.name}</td>
            <td style="text-align: center; font-weight: 800; font-size: 1.2rem;">${p.cards.length}</td>
            <td>
                <div style="display: flex; gap: 6px; justify-content: flex-start;">
                    ${CATEGORIES.map(cat => `
                        <span class="category-tag ${p.cards.includes(cat) ? 'active cat-' + cat.toLowerCase().replace(' ', '-') : ''}" 
                              title="${cat}">
                            ${CATEGORY_ICONS[cat]}
                        </span>
                    `).join('')}
                </div>
            </td>
        `;
        scoreboardBody.appendChild(tr);
    });
}

function updateTurnUI() {
    const currentP = gameState.players[gameState.currentPlayerIndex];
    activePlayerNameEl.textContent = currentP.name;
    activePlayerNameEl.style.color = currentP.color;
    
    // Update Game Mode Badge
    const badge = document.getElementById('game-mode-badge');
    const modeLabels = {
        'fixed-10': '🏁 Carrera de 10',
        'collector': '💎 Coleccionista',
        'plusminus': '🎲 Plus-Minus'
    };
    badge.textContent = modeLabels[gameState.gameMode] || 'Juego';

    // Update Progress Indicator
    const progressContainer = document.getElementById('question-progress-container');
    const progressBar = document.getElementById('question-progress-bar');
    const progressText = document.getElementById('question-counter-text');

    if (gameState.gameMode === 'fixed-10' || gameState.gameMode === 'plusminus') {
        progressContainer.classList.remove('hidden');
        const currentNum = gameState.currentQuestionIndex + 1;
        const displayNum = currentNum > 10 ? 10 : currentNum;
        progressText.textContent = `Pregunta ${displayNum}/10`;
        progressBar.style.width = `${(gameState.currentQuestionIndex / 10) * 100}%`;
        
        const remaining = 10 - gameState.currentQuestionIndex;
        nextQuestionBtn.innerHTML = `Siguiente Pregunta <span style="font-size: 0.8rem; opacity: 0.7; margin-left: 0.5rem;">(${remaining} restantes)</span>`;
    } else {
        progressContainer.classList.add('hidden');
        nextQuestionBtn.innerHTML = `Siguiente Pregunta`;
    }
    nextQuestionBtn.disabled = false;
}

// Game Logic
nextQuestionBtn.onclick = () => {
    nextQuestionBtn.disabled = true;
    triggerChallenge();
};

function nextTurn() {
    gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
    updateTurnUI();
}

// Challenge System
function triggerChallenge() {
    let q;
    const currentP = gameState.players[gameState.currentPlayerIndex];

    if (gameState.gameMode === 'fixed-10') {
        if (gameState.currentQuestionIndex >= 10) {
            showFinalResults();
            return;
        }
        q = gameState.questionPool[gameState.currentQuestionIndex];
    } else if (gameState.gameMode === 'plusminus') {
        if (gameState.currentQuestionIndex >= 10) {
            showFinalResults();
            return;
        }
        q = gameState.questionPool[gameState.currentQuestionIndex];
        if (!q) {
            const numericQuestions = db.preguntas.filter(qq => qq.tipo === "Aproximacion");
            const pool = numericQuestions.length > 0 ? numericQuestions : db.preguntas;
            q = pool[Math.floor(Math.random() * pool.length)];
        }
    } else {
        // Collector mode: Only categories the player DOESN'T have
        // Track per-player question count
        if (currentP.questionsAnswered === undefined) currentP.questionsAnswered = 0;
        currentP.questionsAnswered++;
        gameState.collectorQuestions++; // keep global count
        const missingCats = CATEGORIES.filter(cat => !currentP.cards.includes(cat));
        
        // If for some reason they have all (shouldn't happen before checkWin), use all cats
        const targetCats = missingCats.length > 0 ? missingCats : CATEGORIES;
        const randomCat = targetCats[Math.floor(Math.random() * targetCats.length)];
        
        const catQuestions = db.preguntas.filter(q => q.categoria === randomCat);
        if (catQuestions.length === 0) {
            alert("No hay preguntas para esta categoría faltante. Saltando...");
            nextTurn();
            return;
        }
        q = catQuestions[Math.floor(Math.random() * catQuestions.length)];
    }
    
    showChallengeModal(q);
}

// Icons mapping
const CATEGORY_ICONS = {
    "Geografia": "🌍",
    "Historia": "📜",
    "Ciencia": "🧪",
    "Cultura Pop": "🍿",
    "Deporte": "🏆",
    "Naturaleza": "🌿"
};
const CATEGORY_COLORS = {
    "Geografia": "#3b82f6",
    "Historia": "#f97316",
    "Ciencia": "#a855f7",
    "Cultura Pop": "#ec4899",
    "Deporte": "#14b8a6",
    "Naturaleza": "#22c55e"
};


let timerInterval = null;
let timeLeft = 10;

function startTimer() {
    timeLeft = 10;
    const timerBar = document.getElementById('timer-bar');
    const timerText = document.getElementById('timer-text');
    
    timerBar.classList.remove('urgent');
    timerBar.style.width = '100%';
    timerBar.style.transition = 'none';
    timerText.textContent = "10s";
    
    // Force reflow
    timerBar.offsetHeight;
    
    timerBar.style.transition = 'width 10s linear';
    timerBar.style.width = '0%';

    timerInterval = setInterval(() => {
        timeLeft--;
        if (timerText) timerText.textContent = `${timeLeft}s`;
        
        if (timeLeft <= 3) {
            timerBar.classList.add('urgent');
        }

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeout();
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    const timerBar = document.getElementById('timer-bar');
    if (timerBar) {
        timerBar.style.transition = 'none';
        timerBar.classList.remove('urgent');
    }
}

function handleTimeout() {
    const q = gameState.activeChallenge;
    showFeedback(false, q, null, true);
}

function showChallengeModal(q) {
    gameState.activeChallenge = q;
    const currentP = gameState.players[gameState.currentPlayerIndex];
    
    // Reset Modal Layout and Visibility
    const panelRight = document.querySelector('.modal-panel-right');
    if (panelRight) panelRight.classList.remove('hidden');
    
    // Theme and Header
    const themeWrapper = document.getElementById('modal-theme-wrapper');
    const categoryClass = 'modal-theme-' + q.categoria.toLowerCase().replace(' ', '-');
    themeWrapper.className = 'modal-content ' + categoryClass;
    
    document.getElementById('modal-category').textContent = q.categoria;
    document.getElementById('modal-type').textContent = q.tipo;
    document.getElementById('modal-question').textContent = q.texto;
    
    // Player Turn Indication
    const playerIndicator = document.getElementById('modal-active-player-name');
    playerIndicator.textContent = currentP.name;
    playerIndicator.style.color = currentP.color;

    inputContainer.innerHTML = '';
    feedback.classList.add('hidden');
    submitBtn.classList.remove('hidden');
    closeBtn.classList.add('hidden');
    
    if (gameState.gameMode === 'plusminus') {
        showDicePhase();
    } else {
        showInputPhase(q);
        startTimer();
    }
    
    modal.style.display = 'flex';
}

function showDicePhase() {
    stopTimer();
    const display = document.getElementById('user-ans-display');
    display.classList.add('hidden');
    
    const panelRight = document.querySelector('.modal-panel-right');
    if (panelRight) panelRight.classList.add('hidden');
    
    inputContainer.innerHTML = `
        <div style="text-align: center; display: flex; flex-direction: column; gap: 1.5rem; align-items: center; width: 100%;">
            <p style="font-weight: 800; font-size: 0.8rem; text-transform: uppercase; color: var(--on-surface-variant);">Tira los dados para obtener intentos</p>
            <div style="display: flex; gap: 1rem; justify-content: center;">
                <div id="die-1" class="card" style="width: 70px; height: 70px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0; background: white; color: var(--ink);">?</div>
                <div id="die-2" class="card" style="width: 70px; height: 70px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0; background: white; color: var(--ink);">?</div>
            </div>
            <button id="roll-dice-modal-btn" class="btn-primary" style="width: 100%;">Lanzar Dados 🎲</button>
        </div>
    `;
    
    document.getElementById('roll-dice-modal-btn').onclick = rollDice;
    submitBtn.classList.add('hidden');
}

function rollDice() {
    const d1El = document.getElementById('die-1');
    const d2El = document.getElementById('die-2');
    const btn = document.getElementById('roll-dice-modal-btn');
    btn.disabled = true;
    
    let rolls = 0;
    const interval = setInterval(() => {
        d1El.textContent = Math.floor(Math.random() * 6) + 1;
        d2El.textContent = Math.floor(Math.random() * 6) + 1;
        rolls++;
        if (rolls > 10) {
            clearInterval(interval);
            const r1 = Math.floor(Math.random() * 6) + 1;
            const r2 = Math.floor(Math.random() * 6) + 1;
            d1El.textContent = r1;
            d2El.textContent = r2;
            gameState.attemptsLeft = r1 + r2;
            
            setTimeout(() => {
                showInputPhase(gameState.activeChallenge);
                startTimer();
            }, 800);
        }
    }, 80);
}

function showInputPhase(q) {
    const panelRight = document.querySelector('.modal-panel-right');
    if (panelRight) panelRight.classList.remove('hidden');
    
    const display = document.getElementById('user-ans-display');
    display.classList.remove('hidden');
    submitBtn.classList.remove('hidden');
    
    if (gameState.gameMode === 'plusminus') {
        display.innerHTML = `<span style="font-size: 0.8rem; font-weight: 700; opacity: 0.6; margin-right: 1rem;">VIDAS: ${gameState.attemptsLeft}</span> 0`;
        display.dataset.val = "0";
    } else {
        display.textContent = "0";
    }

    if (q.tipo === "Aproximacion") {
        inputContainer.innerHTML = `
            <div class="numpad">
                <button onclick="pressKey('1')">1</button><button onclick="pressKey('2')">2</button><button onclick="pressKey('3')">3</button>
                <button onclick="pressKey('4')">4</button><button onclick="pressKey('5')">5</button><button onclick="pressKey('6')">6</button>
                <button onclick="pressKey('7')">7</button><button onclick="pressKey('8')">8</button><button onclick="pressKey('9')">9</button>
                <button class="btn-action" onclick="pressKey('C')">C</button><button onclick="pressKey('0')">0</button><button class="btn-action" onclick="pressKey('DEL')">←</button>
            </div>
        `;
        window.currentInput = "";
    } else if (q.tipo === "Mas-Menos") {
        display.classList.add('hidden');
        inputContainer.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 1rem; align-items: center; justify-content: center; width: 100%;">
                <button class="btn-primary" style="padding: 1.2rem; font-size: 1.1rem; width: 100%;" onclick="submitMasMenos('mayor')">MAYOR ↑</button>
                <button class="btn-danger" style="padding: 1.2rem; font-size: 1.1rem; width: 100%;" onclick="submitMasMenos('menor')">MENOR ↓</button>
            </div>
        `;
        submitBtn.classList.add('hidden');
    } else {
        display.classList.add('hidden');
        inputContainer.innerHTML = `
            <div style="display: flex; flex-direction: column; justify-content: center; width: 100%;">
                <input type="text" id="user-ans" placeholder="Tu respuesta" style="font-size: 1.2rem; text-align: center; border: 2px solid var(--primary); width: 100%; padding: 0.8rem; border-radius: 10px;">
            </div>
        `;
    }
}

window.pressKey = (key) => {
    const display = document.getElementById('user-ans-display');
    if (!display) return;
    if (typeof window.currentInput !== 'string') window.currentInput = '';
    if (key === 'C') window.currentInput = '';
    else if (key === 'DEL') window.currentInput = window.currentInput.slice(0, -1);
    else if (window.currentInput.length < 12) window.currentInput += key;

    const value = window.currentInput || '0';
    if (gameState.gameMode === 'plusminus') {
        display.innerHTML = '<span style="font-size: 0.8rem; font-weight: 700; opacity: 0.6; margin-right: 1rem;">VIDAS: ' + gameState.attemptsLeft + '</span> ' + value;
    } else {
        display.textContent = value;
    }
};

window.submitMasMenos = (val) => {
    window.ans = val;
    submitBtn.click();
};

submitBtn.onclick = () => {
    stopTimer();
    const q = gameState.activeChallenge;
    let userVal;
    
    if (q.tipo === "Aproximacion") userVal = window.currentInput;
    else if (q.tipo === "Mas-Menos") userVal = window.ans;
    else userVal = document.getElementById('user-ans').value;
    
    if ((userVal === "" || userVal === undefined) && q.tipo !== "Mas-Menos") {
        startTimer();
        return;
    }
    
    let isCorrect = false;
    let diffPercent = null;
    let hintDir = ""; // "higher" or "lower"

    if (q.tipo === "Aproximacion") {
        const userNum = parseFloat(userVal);
        const realNum = parseFloat(q.respuesta);
        const diff = Math.abs(userNum - realNum);
        
        // In plusminus mode, answer must be EXACT
        const effectiveTolerance = (gameState.gameMode === 'plusminus') ? 0 : (q.tolerancia || 0);
        isCorrect = diff <= effectiveTolerance;
        
        diffPercent = (diff / realNum) * 100;
        hintDir = userNum < realNum ? "MÁS ↑" : "MENOS ↓";
    } else if (q.tipo === "Mas-Menos") {
        isCorrect = userVal === q.respuesta;
    } else {
        isCorrect = userVal.toLowerCase().trim() === q.respuesta.toLowerCase().trim();
    }
    
    if (gameState.gameMode === 'plusminus' && !isCorrect && q.tipo === "Aproximacion") {
        gameState.attemptsLeft--;
        if (gameState.attemptsLeft > 0) {
            // Show temporary hint and keep playing
            showAttemptHint(hintDir);
            return;
        }
    }

    showFeedback(isCorrect, q, diffPercent);
};

function showAttemptHint(direction) {
    const display = document.getElementById('user-ans-display');
    const originalContent = display.innerHTML;
    
    display.innerHTML = `<span style="color: var(--primary); font-size: 1.5rem;">${direction}</span>`;
    
    setTimeout(() => {
        window.currentInput = "";
        display.innerHTML = `<span style="font-size: 0.8rem; font-weight: 700; opacity: 0.6; margin-right: 1rem;">VIDAS: ${gameState.attemptsLeft}</span> 0`;
        startTimer();
    }, 1000);
}

function showFeedback(isCorrect, q, diffPercent, isTimeout = false) {
    stopTimer();
    feedback.classList.remove('hidden');
    
    const currentP = gameState.players[gameState.currentPlayerIndex];
    const feedbackText = document.getElementById('feedback-text');
    if (isTimeout) {
        feedbackText.innerHTML = "⌛ ¡TIEMPO AGOTADO!";
        feedbackText.style.color = 'var(--danger)';
    } else {
        feedbackText.innerHTML = isCorrect ? "¡CASI-CASI! 🎉" : "¡OH NO! 😅";
        feedbackText.style.color = isCorrect ? 'var(--cat-naturaleza)' : 'var(--danger)';
    }
    
    feedback.style.borderColor = isCorrect ? 'var(--cat-naturaleza)' : 'var(--danger)';
    feedback.style.backgroundColor = isCorrect ? '#f0fff4' : '#fff5f5';

    let infoHtml = `<p style="margin-bottom: 0.5rem; font-weight: 500;">${q.informacion || ""}</p>`;
    infoHtml += `<p style="font-size: 1.1rem;">La respuesta exacta era: <strong>${q.respuesta}</strong></p>`;
    
    if (diffPercent !== null && !isTimeout) {
        let hint = "";
        let className = "";
        if (isCorrect) { hint = "🎯 ¡Precisión quirúrgica!"; className = "perfect"; }
        else if (diffPercent < 15) { hint = "🔥 ¡Estuviste muy cerca!"; className = "hot"; }
        else if (diffPercent < 30) { hint = "🌤️ Tibio..."; className = "hot"; }
        else { hint = "❄️ Muy frío..."; className = "cold"; }
        
        infoHtml += `<div class="diff-indicator ${className}">${hint}</div>`;
    }

    document.getElementById('feedback-info').innerHTML = infoHtml;
    
    if (isCorrect) {
        if (!currentP.cards.includes(q.categoria)) {
            currentP.cards.push(q.categoria);
            updateScoreboard();
        }
        // Score points based on mode
        if (gameState.gameMode === 'plusminus') {
            currentP.score += (gameState.attemptsLeft * 10) + (timeLeft || 0);
        } else if (gameState.gameMode === 'fixed-10') {
            // New logic: 100 for perfect, 50 for near, etc.
            if (diffPercent === 0) currentP.score += 100 + (timeLeft || 0);
            else if (diffPercent < 15) currentP.score += 50 + (timeLeft || 0);
            else if (diffPercent < 30) currentP.score += 20 + (timeLeft || 0);
            else currentP.score += 10 + (timeLeft || 0); // Still correct within tolerance
        }
    } else if (gameState.gameMode === 'fixed-10' && diffPercent !== null) {
        // Penalize if very far (e.g., > 100% diff)
        if (diffPercent > 100) currentP.score -= 20;
    }
    
    gameState.currentQuestionIndex++;
    submitBtn.classList.add('hidden');
    closeBtn.classList.remove('hidden');
}


closeBtn.onclick = () => {
    modal.style.display = 'none';
    checkWinCondition();
};

function checkWinCondition() {
    saveGameState();
    const p = gameState.players[gameState.currentPlayerIndex];
    
    if (gameState.gameMode === 'collector') {
        if (p.cards.length >= 6) {
            showFinalResults();
        } else {
            nextTurn();
        }
    } else {
        // Fixed 10 mode
        if (gameState.currentQuestionIndex >= 10) {
            showFinalResults();
        } else {
            nextTurn();
        }
    }
}

function showFinalResults() {
    gameState.isGameOver = true;
    localStorage.removeItem('casi_casi_gamestate');
    const modal = document.getElementById('results-modal');
    const standingsList = document.getElementById('final-standings-list');
    const winnerName = document.getElementById('final-winner-name');
    const winnerMessage = document.getElementById('final-winner-message');

    // Sort players by card count, then by score as tie-breaker (for Carrera and Plus-Minus)
    const sortedPlayers = [...gameState.players].sort((a, b) => {
        if (b.cards.length !== a.cards.length) return b.cards.length - a.cards.length;
        return (b.score || 0) - (a.score || 0);
    });

    const winner = sortedPlayers[0];
    const isTie = sortedPlayers.length > 1 && 
                  sortedPlayers[0].cards.length === sortedPlayers[1].cards.length &&
                  (gameState.gameMode === 'collector' || sortedPlayers[0].score === sortedPlayers[1].score);

    if (isTie) {
        winnerName.textContent = "¡Empate!";
        winnerName.style.color = "var(--ink)";
        winnerMessage.textContent = "Han demostrado el mismo nivel de conocimiento";
    } else {
        winnerName.textContent = `¡${winner.name}!`;
        winnerName.style.color = winner.color;
        
        if (gameState.gameMode === 'plusminus') winnerMessage.textContent = "Líder en precisión y rapidez";
        else if (gameState.gameMode === 'fixed-10') winnerMessage.textContent = "¡Dominio total de las categorías!";
        else winnerMessage.textContent = "Coleccionista supremo de conocimiento";
    }

    // --- Save High Scores ---
    const now = new Date();
    const dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isSolo = gameState.players.length === 1;

    if (isSolo) {
        // Solo: always save the single player's record
                    const p = sortedPlayers[0];
                    if (gameState.gameMode === 'collector') {
                        const totalTimeSec = Math.floor((Date.now() - gameState.startTime) / 1000);
                        const qCount = p.questionsAnswered; // Always use player's own question count
                        saveHighScore('collector', {
                            name: p.name,
                            questions: qCount,
                            time: totalTimeSec,
                            date: dateStr
                        });        } else {
            saveHighScore(gameState.gameMode, {
                name: p.name,
                score: p.score,
                date: dateStr
            });
        }
            } else if (!isTie) {
                // Multiplayer: save only the winner's record
                const p = sortedPlayers[0];
                if (gameState.gameMode === 'collector') {
                    const totalTimeSec = Math.floor((Date.now() - gameState.startTime) / 1000);
                    const qCount = p.questionsAnswered; // Always use player's own question count
                    saveHighScore('collector', {
                        name: `${p.name} 🏆`,
                        questions: qCount,
                        time: totalTimeSec,
                        date: dateStr
                    });        } else {
            saveHighScore(gameState.gameMode, {
                name: `${p.name} 🏆`,
                score: p.score,
                date: dateStr
            });
        }
    }

    standingsList.innerHTML = '';
    sortedPlayers.forEach((p, index) => {

        const row = document.createElement('div');
        row.className = 'card';
        row.style.margin = '0';
        row.style.padding = '1rem 1.5rem';
        row.style.display = 'flex';
        row.style.alignItems = 'center';
        row.style.justifyContent = 'space-between';
        row.style.gap = '1rem';
        row.style.background = index === 0 && !isTie ? 'var(--background)' : 'white';
        
        let scoreInfo = '';
        if (gameState.gameMode === 'plusminus') {
            scoreInfo = `<div style="font-size: 0.7rem; font-weight: 700; color: var(--primary);">${p.score} Pts (Intentos guardados + tiempo)</div>`;
        } else if (gameState.gameMode === 'fixed-10') {
            scoreInfo = `<div style="font-size: 0.7rem; font-weight: 700; color: var(--primary);">${p.score} Pts (Precisión + tiempo)</div>`;
        } else if (gameState.gameMode === 'collector' && gameState.players.length === 1) {
            const totalTimeSec = Math.floor((Date.now() - gameState.startTime) / 1000);
            scoreInfo = `<div style="font-size: 0.7rem; font-weight: 700; color: var(--primary);">${gameState.collectorQuestions} preguntas en ${totalTimeSec}s</div>`;
        }

        const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
        row.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <span style="font-weight: 800; font-size: 1.5rem; color: var(--ink); width: 30px;">#${index + 1}</span>
                <div style="text-align: left;">
                    <div style="font-weight: 800; color: ${p.color}; font-size: 1.1rem;">${esc(p.name)}</div>
                    <div style="font-size: 0.8rem; font-weight: 600; opacity: 0.7; text-transform: uppercase;">${p.cards.length} Tarjetas</div>
                    ${scoreInfo}
                </div>
            </div>
            <div style="display: flex; gap: 4px;">
                ${CATEGORIES.map(cat => `
                    <span style="width: 20px; height: 20px; border-radius: 50%; background-color: ${p.cards.includes(cat) ? 'var(--cat-' + cat.toLowerCase().replace(' ', '-') + ')' : '#eee'}; border: ${p.cards.includes(cat) ? '1px solid var(--ink)' : 'none'}; opacity: ${p.cards.includes(cat) ? 1 : 0.2};"></span>
                `).join('')}
            </div>
        `;
        standingsList.appendChild(row);
    });

    modal.style.display = 'flex';
}


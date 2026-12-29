/**
 * Tutti Quanti - App Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
    let db = null;
    const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");

    let currentGame = {
        active: false,
        mode: null,
        category: null,
        timer: null,
        timeLeft: 0,
        round: 1,
        inputs: {},
        roundLetters: alphabet,
        results: []
    };

    let userRole = 'player'; // 'player' or 'admin'
    let userName = '';

    let session = {
        active: false,
        totalScore: 0,
        currentRound: 0,
        maxRounds: Infinity
    };

    // --- DOM ELEMENTS ---
    const loginScreen = document.getElementById('login-screen');
    const mainContent = document.getElementById('main-content');
    const inputUserName = document.getElementById('user-name');
    const btnLogin = document.getElementById('btn-login');
    const welcomeMessage = document.getElementById('welcome-message');
    const adminAccess = document.getElementById('admin-access');

    const selectionScreen = document.getElementById('selection-screen');
    const gameScreen = document.getElementById('game-screen');
    const modeList = document.getElementById('mode-list');
    const levelList = document.getElementById('level-list');
    const subcatList = document.getElementById('subcat-list');
    const selectionTitle = document.getElementById('selection-title');
    const selectionBack = document.getElementById('selection-back');
    const breadcrumb = document.getElementById('breadcrumb');
    const breadcrumbMode = document.getElementById('breadcrumb-mode');
    const breadcrumbLevel = document.getElementById('breadcrumb-level');
    const btnPlayRandom = document.getElementById('btn-play-random');
    const randomInfo = document.getElementById('random-info');

    const alphabetGrid = document.getElementById('alphabet-grid');
    const timerDisplay = document.getElementById('game-timer');
    const categoryNameDisplay = document.getElementById('game-category-name');
    const modeBadge = document.getElementById('game-mode-badge');
    const levelBadge = document.getElementById('game-level-badge');
    const btnTuttiQuanti = document.getElementById('btn-tutti-quanti');
    const resultsModal = document.getElementById('results-modal');
    const alertModal = document.getElementById('alert-modal');
    const helpModal = document.getElementById('help-modal');
    const helpContent = document.getElementById('help-content');
    const btnHelp = document.getElementById('btn-help');

    let selectionState = {
        mode: null,
        level: null
    };

    const helpData = {
        selection: `
            <p><strong>¡Bienvenido a Tutti Quanti!</strong> Para empezar a jugar:</p>
            <ul>
                <li><strong>Modo Aleatorio:</strong> Presioná el botón grande para una partida rápida.</li>
                <li><strong>Selección Manual:</strong> Elegí modo, categoría y subcategoría.</li>
                <li><strong>Modo 10 x 100:</strong> 10 rondas, 10 letras al azar, 100 s. El ranking viaja en <code>records.js</code> (hub MoroGames).</li>
                <li><strong>Una sola palabra</strong> por respuesta (sin espacios ni guiones).</li>
                <li><strong>Backup:</strong> Admin → Backup / Exportar → descargar <code>db.js</code> / <code>records.js</code> y subirlos al servidor.</li>
            </ul>
        `,
        game: `
            <p><strong>Reglas de la Ronda:</strong></p>
            <ul>
                <li>Escribe <strong>una sola palabra</strong> que comience con la letra indicada (sin espacios ni guiones).</li>
                <li>Personas: usá <strong>apellido o seudónimo</strong> (Cruise, Pitt). Bandas: Queen sí, Rolling Stones no.</li>
                <li>Presiona <strong>Enter</strong> para saltar rápidamente al siguiente campo.</li>
                <li>Si terminas antes, presiona <strong>TUTTI QUANTI</strong> para obtener bonos.</li>
                <li><strong>Cuidado:</strong> Si presionas Tutti Quanti con menos de 3 respuestas, se te restarán 50 puntos.</li>
            </ul>
        `,
        '10x100': `
            <p><strong>Modo 10 x 100:</strong></p>
            <ul>
                <li>Tienes 100 segundos para completar 10 letras.</li>
                <li>El juego tiene 10 rondas automáticas.</li>
                <li>Al final verás tu puntuación total acumulada.</li>
            </ul>
        `
    };

    // --- INITIALIZATION ---
    async function init() {
        db = await Utils.loadDB();
        if (!db) {
            showAlert("Error al cargar la base de datos. Verificá que db.js esté en la misma carpeta.", "Error Crítico");
            return;
        }

        // Ranking portable: fusiona records.js (USB) + cache del navegador
        Utils.loadRanking();

        // Hub siempre disponible (MoroGames). En file:// el fetch falla; no ocultar.
        const hubBtn = document.getElementById('btn-hub-home');
        if (hubBtn) hubBtn.style.display = 'flex';
        
        Utils.applyStyles(db.configuracion);
        renderModes();
        setupEventListeners();
    }

    function showHelp() {
        if (gameScreen.style.display === 'block') {
            helpContent.innerHTML = currentGame.is10x100 ? helpData['10x100'] : helpData.game;
        } else {
            helpContent.innerHTML = helpData.selection;
        }
        helpModal.classList.add('active');
    }

    function renderModes() {
        selectionState = { mode: null, level: null };
        currentGame.active = false;
        clearInterval(currentGame.timer);
        
        hideAllLists();
        selectionScreen.style.display = 'block';
        gameScreen.style.display = 'none';
        resultsModal.classList.remove('active');
        
        modeList.style.display = 'grid';
        selectionTitle.textContent = "Elegí un modo de juego";
        selectionBack.style.display = 'none';
        breadcrumb.style.display = 'none';
        randomInfo.textContent = "Se elegirá un Modo, Categoría y Subcategoría al azar.";

        modeList.innerHTML = '';
        db.categorias.filter(c => c.activa).forEach(cat => {
            const subcats = db.subcategorias.filter(s => s.categoria_id === cat.id);
            const wordCount = db.palabras.filter(p => subcats.some(s => s.id === p.subcategoria_id)).length;
            
            const btn = document.createElement('button');
            btn.className = 'btn-primary';
            btn.innerHTML = `${cat.nombre} <small>(${wordCount})</small>`;
            btn.onclick = () => selectMode(cat);
            modeList.appendChild(btn);
        });

        // Añadir Botón Modo Especial 10 x 100
        const btn10x100 = document.createElement('button');
        btn10x100.className = 'btn-magenta';
        btn10x100.innerHTML = `<i class="fas fa-bolt"></i> MODO 10 x 100 <br><small>10 letras / 100 seg</small>`;
        btn10x100.onclick = () => renderQuickSubcategorySelection();
        modeList.appendChild(btn10x100);
    }

    function renderQuickSubcategorySelection() {
        hideAllLists();
        subcatList.style.display = 'grid';
        selectionTitle.textContent = "10 x 100: Elegí cualquier subcategoría";
        selectionBack.style.display = 'block';
        breadcrumb.style.display = 'none';

        // Añadir buscador
        const searchContainer = document.createElement('div');
        searchContainer.style.gridColumn = '1 / -1';
        searchContainer.style.marginBottom = '20px';
        searchContainer.innerHTML = `
            <input type="text" id="quick-search" placeholder="🔍 Buscar subcategoría..." 
                   style="width:100%; padding:12px; border-radius:10px; border:2px solid var(--primary-color); font-size:1.1rem;">
        `;
        
        const renderFilteredSubcats = (filter = "") => {
            const container = document.getElementById('quick-subcat-container') || document.createElement('div');
            container.id = 'quick-subcat-container';
            container.style.display = 'grid';
            container.style.gridTemplateColumns = 'repeat(auto-fit, minmax(200px, 1fr))';
            container.style.gap = '15px';
            container.style.gridColumn = '1 / -1';
            container.innerHTML = '';
            
            const normalizedFilter = Utils.normalize(filter);
            
            db.subcategorias.forEach(sub => {
                if (filter && !Utils.normalize(sub.nombre).includes(normalizedFilter)) return;
                
                const wordCount = db.palabras.filter(p => p.subcategoria_id === sub.id).length;
                if (wordCount === 0) return;

                const btn = document.createElement('button');
                btn.className = 'btn-magenta';
                btn.innerHTML = `${sub.nombre} <small>(${wordCount})</small>`;
                btn.onclick = () => {
                    session = { active: true, totalScore: 0, currentRound: 0, maxRounds: 10 };
                    startRound(sub, true);
                };
                container.appendChild(btn);
            });
            return container;
        };

        subcatList.innerHTML = '';
        subcatList.appendChild(searchContainer);
        const subcatContainer = renderFilteredSubcats();
        subcatList.appendChild(subcatContainer);

        document.getElementById('quick-search').oninput = (e) => {
            renderFilteredSubcats(e.target.value);
        };
    }

    function selectMode(cat) {
        selectionState.mode = cat;
        renderLevels();
    }

    function renderLevels() {
        hideAllLists();
        levelList.style.display = 'grid';
        selectionTitle.textContent = "Elegí una categoría (padre)";
        selectionBack.style.display = 'block';
        breadcrumb.style.display = 'flex';
        breadcrumbMode.textContent = selectionState.mode.nombre;
        breadcrumbLevel.style.display = 'none';
        randomInfo.textContent = `Se elegirá una Categoría y Subcategoría al azar dentro de ${selectionState.mode.nombre}.`;

        levelList.innerHTML = '';
        // Find levels that have subcategories for this mode
        const subcatsInMode = db.subcategorias.filter(s => s.categoria_id === selectionState.mode.id);
        const levelIds = [...new Set(subcatsInMode.map(s => s.nivel_id))];
        const levelsInMode = db.niveles.filter(n => levelIds.includes(n.id));

        levelsInMode.forEach(lvl => {
            const subcatsInLvl = subcatsInMode.filter(s => s.nivel_id === lvl.id);
            const wordCount = db.palabras.filter(p => subcatsInLvl.some(s => s.id === p.subcategoria_id)).length;

            const btn = document.createElement('button');
            btn.className = 'btn-primary';
            btn.innerHTML = `${lvl.nombre} <small>(${wordCount})</small>`;
            btn.onclick = () => selectLevel(lvl);
            levelList.appendChild(btn);
        });
    }

    function selectLevel(lvl) {
        selectionState.level = lvl;
        renderSubcategories();
    }

    function renderSubcategories() {
        hideAllLists();
        subcatList.style.display = 'grid';
        selectionTitle.textContent = "Elegí una subcategoría (hijo)";
        breadcrumbLevel.style.display = 'inline-block';
        breadcrumbLevel.textContent = selectionState.level.nombre;
        randomInfo.textContent = `Se elegirá una Subcategoría al azar dentro de ${selectionState.mode.nombre} > ${selectionState.level.nombre}.`;

        subcatList.innerHTML = '';
        const subcats = db.subcategorias.filter(s => 
            s.categoria_id === selectionState.mode.id && 
            s.nivel_id === selectionState.level.id
        );

        subcats.forEach(sub => {
            const wordCount = db.palabras.filter(p => p.subcategoria_id === sub.id).length;
            const btn = document.createElement('button');
            btn.className = 'btn-magenta';
            btn.innerHTML = `${sub.nombre} <small>(${wordCount})</small>`;
            btn.onclick = () => startRound(sub);
            subcatList.appendChild(btn);
        });
    }

    function playRandom() {
        let possibleSubcats = [];

        if (selectionState.level) {
            // Random within current level
            possibleSubcats = db.subcategorias.filter(s => 
                s.categoria_id === selectionState.mode.id && 
                s.nivel_id === selectionState.level.id
            );
        } else if (selectionState.mode) {
            // Random within current mode
            possibleSubcats = db.subcategorias.filter(s => s.categoria_id === selectionState.mode.id);
        } else {
            // Pure random
            possibleSubcats = db.subcategorias;
        }

        if (possibleSubcats.length > 0) {
            const randomSub = possibleSubcats[Math.floor(Math.random() * possibleSubcats.length)];
            startRound(randomSub);
        } else {
            showAlert("No hay subcategorías disponibles para elegir al azar.", "Aviso");
        }
    }

    function hideAllLists() {
        modeList.style.display = 'none';
        levelList.style.display = 'none';
        subcatList.style.display = 'none';
    }

    function setupEventListeners() {
        btnLogin.onclick = () => {
            const name = inputUserName.value.trim();
            if (!name) {
                showAlert("Por favor, ingresá tu nombre para jugar.", "Aviso");
                return;
            }
            userName = name;
            const isAdmin = window.MoroGamesAdmin
                ? MoroGamesAdmin.isAdminName(name)
                : ['admin', 'clarigp', 'clari', 'diego', 'moro'].includes(name.toLowerCase());
            userRole = isAdmin ? 'admin' : 'player';
            
            loginScreen.style.display = 'none';
            mainContent.style.display = 'block';
            welcomeMessage.textContent = '¡Hola, ' + userName + '!';
            
            if (userRole === 'admin') {
                adminAccess.style.display = 'block';
            }
        };

        // Permitir login con Enter
        inputUserName.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') btnLogin.click();
        });

        btnHelp.onclick = () => showHelp();
        btnPlayRandom.onclick = () => playRandom();

        document.getElementById('btn-back-selection').onclick = () => {
            if (selectionState.level) {
                selectionState.level = null;
                renderLevels();
            } else if (selectionState.mode) {
                renderModes();
            }
        };

        document.getElementById('btn-quit').onclick = () => {
            session.active = false;
            renderModes();
        };
        document.getElementById('btn-restart').onclick = () => {
            session.currentRound--; // Decr to maintain same round number on restart
            startRound(currentGame.category, currentGame.is10x100);
        };
        btnTuttiQuanti.onclick = () => finishRound();

        document.querySelectorAll('.close-modal').forEach(span => {
            span.onclick = () => {
                resultsModal.classList.remove('active');
                alertModal.classList.remove('active');
                helpModal.classList.remove('active');
            };
        });

        document.querySelector('#alert-modal .close-btn').onclick = () => {
            alertModal.classList.remove('active');
        };

        document.querySelector('#help-modal .close-btn').onclick = () => {
            helpModal.classList.remove('active');
        };

        document.getElementById('btn-finish-game').onclick = () => {
            session.active = false;
            renderModes();
        };
        document.getElementById('btn-next-round').onclick = () => {
            resultsModal.classList.remove('active');
            if (currentGame.is10x100) {
                // En modo 10x100, la siguiente ronda elige una subcategoría al azar automáticamente
                const validSubcats = db.subcategorias.filter(s => {
                    return db.palabras.some(p => p.subcategoria_id === s.id);
                });
                const nextSub = validSubcats[Math.floor(Math.random() * validSubcats.length)];
                startRound(nextSub, true);
            } else {
                startRound(currentGame.category, false);
            }
        };

        // Enter key to jump to next input
        alphabetGrid.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
                const inputs = Array.from(alphabetGrid.querySelectorAll('input:not([disabled])'));
                const index = inputs.indexOf(e.target);
                if (index > -1 && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
            }
        });

        // Enforce single word (no spaces/hyphens) and uppercase
        alphabetGrid.addEventListener('keypress', (e) => {
            if (e.target.tagName === 'INPUT' && (e.key === ' ' || e.key === '-' || e.key === '/' || e.key === '–' || e.key === '—')) {
                e.preventDefault();
            }
        });

        alphabetGrid.addEventListener('input', (e) => {
            if (e.target.tagName === 'INPUT') {
                e.target.value = e.target.value.replace(/[\s\-–—/]/g, '').toUpperCase();
            }
        });
    }

    // --- GAME ACTIONS ---
    function startRound(subcat, is10x100 = false) {
        resultsModal.classList.remove('active');

        if (!session.active) {
            session = { active: true, totalScore: 0, currentRound: 1, maxRounds: is10x100 ? 10 : Infinity };
        } else {
            session.currentRound++;
        }

        const mode = db.categorias.find(c => c.id === subcat.categoria_id);
        const nivel = db.niveles.find(n => n.id === subcat.nivel_id);

        let roundLetters = alphabet;
        let timeLimit = db.configuracion.tiempo_por_ronda;

        if (is10x100) {
            timeLimit = 100;
            const globalDisabled = db.configuracion.letras_anuladas || [];
            const subcatDisabled = subcat.letras_anuladas || [];
            const disabledLetters = [...new Set([...globalDisabled, ...subcatDisabled])];
            
            const availableLetters = alphabet.filter(l => !disabledLetters.includes(l));
            roundLetters = availableLetters.sort(() => 0.5 - Math.random()).slice(0, 10).sort();
        }

        currentGame = {
            active: true,
            mode: mode,
            category: subcat,
            nivel: nivel,
            timeLeft: timeLimit,
            is10x100: is10x100,
            roundLetters: roundLetters,
            inputs: {}
        };

        renderGameUI();
        startTimer();
    }

    function renderGameUI() {
        selectionScreen.style.display = 'none';
        gameScreen.style.display = 'block';
        
        modeBadge.textContent = currentGame.is10x100 ? `10x100 (Ronda ${session.currentRound}/10)` : currentGame.mode.nombre;
        if (session.active && session.maxRounds !== Infinity && !currentGame.is10x100) {
             modeBadge.textContent += ` (Ronda ${session.currentRound}/${session.maxRounds})`;
        }
        modeBadge.style.background = currentGame.is10x100 ? "var(--magenta)" : "";
        
        levelBadge.textContent = currentGame.nivel ? currentGame.nivel.nombre : 'Gral';
        categoryNameDisplay.textContent = currentGame.category.nombre;
        
        alphabetGrid.innerHTML = '';
        const globalDisabled = db.configuracion.letras_anuladas || [];
        const subcatDisabled = currentGame.category.letras_anuladas || [];
        const disabledLetters = [...new Set([...globalDisabled, ...subcatDisabled])];
        
        currentGame.roundLetters.forEach(letter => {
            const isDisabled = !currentGame.is10x100 && disabledLetters.includes(letter);
            const row = document.createElement('div');
            row.className = 'letter-row';
            row.innerHTML = `
                <div class="letter-box">${letter}</div>
                <input type="text" data-letter="${letter}" 
                       placeholder="Palabra..." 
                       ${isDisabled ? 'disabled' : ''} 
                       maxlength="50">
            `;
            alphabetGrid.appendChild(row);
        });

        updateTimerUI();
    }

    function startTimer() {
        if (currentGame.timer) clearInterval(currentGame.timer);
        currentGame.timer = setInterval(() => {
            currentGame.timeLeft--;
            updateTimerUI();
            if (currentGame.timeLeft <= 0) {
                finishRound();
            }
        }, 1000);
    }

    function updateTimerUI() {
        const mins = Math.floor(currentGame.timeLeft / 60);
        const secs = currentGame.timeLeft % 60;
        timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        if (currentGame.timeLeft < 10) timerDisplay.style.color = 'red';
        else timerDisplay.style.color = '';
    }

    async function finishRound() {
        clearInterval(currentGame.timer);
        currentGame.active = false;
        
        // Collect inputs
        const inputs = alphabetGrid.querySelectorAll('input');
        inputs.forEach(input => {
            currentGame.inputs[input.dataset.letter] = input.value.trim();
            input.disabled = true;
        });

        btnTuttiQuanti.disabled = true;
        btnTuttiQuanti.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Validando...';

        await validateAndShowResults();
        
        btnTuttiQuanti.disabled = false;
        btnTuttiQuanti.innerHTML = '<i class="fas fa-check-circle"></i> TUTTI QUANTI';
    }

    async function validateAndShowResults() {
        const results = [];
        let totalScore = 0;
        const seenWords = new Set();

        const globalDisabled = db.configuracion.letras_anuladas || [];
        const subcatDisabled = currentGame.category.letras_anuladas || [];
        const disabledLetters = [...new Set([...globalDisabled, ...subcatDisabled])];

        // Count answered words
        const answeredCount = Object.values(currentGame.inputs).filter(v => v.length > 0).length;

        for (const letter of currentGame.roundLetters) {
            if (!currentGame.is10x100 && disabledLetters.includes(letter)) continue;
            
            const word = currentGame.inputs[letter] || "";
            const result = {
                letter,
                word,
                status: 'incorrect',
                points: 0,
                explanation: ''
            };

            if (!word) {
                result.status = 'incorrect';
                result.points = 0; // Vacio no suma ni resta
                result.explanation = 'Vacio';
            } else if (word.length === 1 && Utils.normalize(word) === Utils.normalize(letter)) {
                result.status = 'incorrect';
                result.points = 0; // Solo inicial no suma ni resta
                result.explanation = 'Solo la inicial';
            } else if (Utils.normalize(word).charAt(0) !== Utils.normalize(letter)) {
                result.status = 'incorrect';
                result.points = db.configuracion.puntos_incorrecta;
                result.explanation = 'Letra incorrecta';
            } else if (seenWords.has(Utils.normalize(word))) {
                result.status = 'incorrect';
                result.points = db.configuracion.puntos_repetida;
                result.explanation = 'Palabra repetida';
            } else {
                // Check in DB
                const dbMatch = db.palabras.find(p => 
                    p.subcategoria_id === currentGame.category.id && 
                    Utils.normalize(p.palabra) === Utils.normalize(word)
                );

                if (dbMatch) {
                    result.status = 'correct';
                    result.points = db.configuracion.puntos_correcta;
                    result.explanation = '¡Correcta!';
                    seenWords.add(Utils.normalize(word));
                } else {
                    // Fuzzy match check
                    const similar = db.palabras.filter(p => p.subcategoria_id === currentGame.category.id && p.letra === letter);
                    let bestFuzzy = null;
                    for (const s of similar) {
                        const dist = Utils.levenshtein(Utils.normalize(word), Utils.normalize(s.palabra));
                        if (dist <= 2) {
                            bestFuzzy = s.palabra;
                            break;
                        }
                    }

                    if (bestFuzzy) {
                        result.status = 'fuzzy';
                        result.points = Math.floor(db.configuracion.puntos_correcta * 0.7);
                        result.explanation = `Casi! (${bestFuzzy})`;
                        seenWords.add(Utils.normalize(word));
                    } else {
                        result.status = 'incorrect';
                        result.points = db.configuracion.puntos_incorrecta;
                        result.explanation = 'No encontrada';
                    }
                }
            }
            results.push(result);
            totalScore += result.points;
        }

        // Penalización por pocos campos (menos de 3)
        if (answeredCount < 3) {
            totalScore -= 50;
            results.push({
                letter: 'PENAL',
                word: 'Menos de 3 respuestas',
                status: 'incorrect',
                points: -50,
                explanation: 'Penalización por terminar rápido'
            });
        }

        // Time Bonus (solo si respondió al menos 3)
        if (currentGame.timeLeft > 0 && answeredCount >= 3) {
            const bonus = Math.floor(currentGame.timeLeft / 10) * 5; // Example bonus logic
            if (bonus > 0) {
                totalScore += bonus;
                results.push({
                    letter: 'TIME',
                    word: `Bonus tiempo (${currentGame.timeLeft}s)`,
                    status: 'correct',
                    points: bonus,
                    explanation: 'Bonus por terminar antes'
                });
            }
        }

        session.totalScore += totalScore;
        renderResults(results, totalScore);
    }

    function renderResults(results, score) {
        const list = document.getElementById('results-list');
        list.innerHTML = '';
        
        results.forEach(res => {
            const card = document.createElement('div');
            card.className = `result-card ${res.status}`;
            
            let adminAction = '';
            if (userRole === 'admin' && res.word && (res.status === 'incorrect' || res.status === 'fuzzy')) {
                adminAction = `
                    <button class="btn-add-db" onclick="window.addWordToDB('${res.letter}', '${res.word}')" 
                            title="Agregar al diccionario" 
                            style="padding: 2px 8px; font-size: 0.7rem; margin-top: 5px; background: var(--accent-color);">
                        <i class="fas fa-plus"></i> Validar
                    </button>
                `;
            }

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; font-weight:900;">
                    <span>${res.letter}: ${res.word || '---'}</span>
                    <span style="color: ${res.points >= 0 ? 'green' : 'red'}">${res.points > 0 ? '+' : ''}${res.points}</span>
                </div>
                <small>${res.explanation}</small>
                ${adminAction}
            `;
            list.appendChild(card);
        });

        document.getElementById('results-score').innerHTML = `
            <div style="font-size: 1.1rem; margin-bottom: 5px;">Puntos Ronda: ${score}</div>
            ${session.maxRounds !== Infinity ? `<div style="color: var(--magenta); font-weight: bold;">Acumulado: ${session.totalScore}</div>` : ''}
        `;
        document.getElementById('results-category-info').innerHTML = `
            ${currentGame.category.nombre} (${currentGame.nivel ? currentGame.nivel.nombre : 'Gral'})<br>
            ${session.maxRounds !== Infinity ? `<span class="badge badge-magenta" style="margin-top:5px;">Ronda ${session.currentRound} de ${session.maxRounds}</span>` : ''}
        `;

        const btnNext = document.getElementById('btn-next-round');
        const btnRanking = document.getElementById('btn-show-ranking');
        if (btnRanking) btnRanking.style.display = 'none';

        if (session.currentRound < session.maxRounds) {
            btnNext.innerHTML = `<i class="fas fa-play"></i> Siguiente Ronda`;
            btnNext.style.display = 'inline-block';
        } else {
            btnNext.style.display = 'none';
            // Mostrar puntaje final si es un modo con límite
            if (session.maxRounds !== Infinity) {
                document.getElementById('results-score').innerHTML = `
                    <div style="font-size: 1.2rem; margin-bottom: 10px;">¡Juego Terminado!</div>
                    <div style="background: var(--magenta); color: white; padding: 15px; border-radius: 10px; font-size: 1.5rem;">
                        PUNTUACIÓN TOTAL: ${session.totalScore}
                    </div>
                `;

                // Guardar en ranking si es modo 10x100
                if (currentGame.is10x100) {
                    save10x100Score(session.totalScore);
                    if (btnRanking) btnRanking.style.display = 'inline-block';
                }
            }
        }

        resultsModal.classList.add('active');

        // Update history
        db.historial_puntuaciones.unshift({
            fecha: new Date().toISOString(),
            categoria: currentGame.category.nombre,
            puntos: score
        });
        Utils.saveDB(db);
    }

    function showAlert(message, title = "Aviso") {
        document.getElementById('alert-title').textContent = title;
        document.getElementById('alert-message').textContent = message;
        alertModal.classList.add('active');
    }

    window.addWordToDB = async (letter, word) => {
        const clean = (word || '').trim();
        if (!Utils.isSingleWord(clean)) {
            showAlert('Solo palabras simples (sin espacios ni guiones).\nUsá apellido o una sola palabra clave: Cruise, Queen, Matrix.', 'Regla del juego');
            return;
        }
        if (!confirm(`¿Quieres agregar "${clean}" como palabra válida para "${currentGame.category.nombre}"?`)) return;

        const newWord = {
            id: Date.now(),
            subcategoria_id: currentGame.category.id,
            letra: Utils.letterOf(clean),
            palabra: clean,
            activa: true
        };

        db.palabras.push(newWord);
        await Utils.saveDB(db, { syncFile: true });
        
        // Deshabilitar el botón pulsado
        const btns = document.querySelectorAll('.btn-add-db');
        btns.forEach(b => {
            if (b.getAttribute('onclick').includes(`'${word}'`)) {
                b.disabled = true;
                b.innerHTML = '<i class="fas fa-check"></i> Agregada';
                b.style.background = '#28a745';
            }
        });

        const linked = typeof isRootLinked === 'function' ? await isRootLinked() : false;
        if (linked) {
            showAlert(`"${clean}" agregada y sincronizada al pendrive (db.js).`, "Éxito");
        } else {
            showAlert(`"${clean}" agregada en este PC. Para llevarla en el USB: Admin → Backup → Sincronizar / Descargar db.js.`, "Éxito");
        }
    };

    // --- RANKING LOGIC ---
    window.save10x100Score = async (score) => {
        try {
            let ranking = Utils.loadRanking();
            ranking.push({
                name: userName || 'Anónimo',
                score: score,
                date: new Date().toLocaleString()
            });
            ranking = Utils.saveRanking(ranking.sort((a, b) => b.score - a.score));

            // Solo escribe en USB si la carpeta está vinculada (sin forzar descargas al jugador)
            const result = await Utils.syncRecordsToPendrive(ranking, { downloadFallback: false });
            if (result === 'written') {
                console.log('[TQ] records.js sincronizado al pendrive.');
            } else if (userRole === 'admin') {
                console.info('[TQ] Ranking en localStorage. Vinculá la carpeta o exportá records.js desde Admin.');
            }
        } catch (e) {
            console.error('Error saving ranking:', e);
        }
    };



    const rankingModal = document.getElementById('ranking-modal');
    const btnShowRanking = document.getElementById('btn-show-ranking');
    const btnPlayAgain = document.getElementById('btn-play-again');

    if (btnShowRanking) {
        btnShowRanking.onclick = () => {
            resultsModal.classList.remove('active');
            renderRanking();
            rankingModal.classList.add('active');
        };
    }

    if (btnPlayAgain) {
        btnPlayAgain.onclick = () => {
            rankingModal.classList.remove('active');
            session.active = false;
            renderModes(); // Go back to mode selection or start round
            // Optionally, automatically restart 10x100:
            // const validSubcats = db.subcategorias.filter(s => db.palabras.some(p => p.subcategoria_id === s.id));
            // const randomSub = validSubcats[Math.floor(Math.random() * validSubcats.length)];
            // startRound(randomSub, true);
        };
    }

    function renderRanking() {
        const list = document.getElementById('ranking-list');
        list.innerHTML = '';
        try {
            const ranking = Utils.loadRanking();
            if (ranking.length === 0) {
                list.innerHTML = '<p style="text-align: center; color: #666;">Aún no hay records.</p>';
                return;
            }
            
            const table = document.createElement('table');
            table.className = 'admin-table'; // Reusing admin table styles if available, or just standard
            table.style.width = '100%';
            table.style.borderCollapse = 'collapse';
            
            const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
            table.innerHTML = `
                <thead>
                    <tr style="border-bottom: 2px solid var(--primary-color);">
                        <th style="padding: 10px; text-align: left;">#</th>
                        <th style="padding: 10px; text-align: left;">Jugador</th>
                        <th style="padding: 10px; text-align: right;">Puntos</th>
                        <th style="padding: 10px; text-align: right;">Fecha</th>
                    </tr>
                </thead>
                <tbody>
                    ${ranking.map((r, i) => {
                        let medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`;
                        return `
                        <tr style="border-bottom: 1px solid #eee;">
                            <td style="padding: 10px;">${medal}</td>
                            <td style="padding: 10px; font-weight: bold;">${esc(r.name)}</td>
                            <td style="padding: 10px; text-align: right; color: var(--magenta); font-weight: 900;">${esc(r.score)}</td>
                            <td style="padding: 10px; text-align: right; font-size: 0.8rem; color: #666;">${esc(r.date)}</td>
                        </tr>
                        `;
                    }).join('')}
                </tbody>
            `;
            list.appendChild(table);
        } catch (e) {
            list.innerHTML = '<p>Error cargando el ranking.</p>';
        }
    }

    // Add close logic for new modals
    document.querySelectorAll('#ranking-modal .close-modal, #ranking-modal .close-btn').forEach(btn => {
        btn.onclick = () => rankingModal.classList.remove('active');
    });

    init();
});
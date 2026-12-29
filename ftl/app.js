/** Portable bootstrap: locations from db.js + localStorage merge */
    let LOCATIONS = [];
    let dataReady = false;

    async function bootFTL() {
        const startBtn = document.querySelector('#welcome-screen .btn');
        if (startBtn) startBtn.disabled = true;
        if (typeof FTLUtils !== 'undefined') {
            const db = await FTLUtils.loadDB();
            LOCATIONS = db.locations || [];
            FTLUtils.loadRanking();
        } else if (window.ftlDB && Array.isArray(window.ftlDB.locations)) {
            LOCATIONS = window.ftlDB.locations;
        }
        dataReady = LOCATIONS.length > 0;
        if (startBtn) startBtn.disabled = !dataReady;
        if (!dataReady) {
            console.error('[FTL] Sin ubicaciones. Verificá db.js.');
        } else {
            console.log('[FTL] Listo con ' + LOCATIONS.length + ' ubicaciones');
        }
    }
    bootFTL();

    /**
     * GAME STATE
     */
    let state = {
        playerName: "",
        roundsTotal: 10,
        currentRound: 0,
        totalScore: 0,
        timer: 0,
        timerInterval: null,
        currentTarget: null,
        usedLocations: [],
        gameActive: false,
        map: null,
        mapTileLayer: null,
        playerMarker: null,
        targetMarker: null,
        connectingLine: null,
        difficulty: "Medio",
        category: "Todas"
    };

    /**
     * INITIALIZATION
     */
    function initMap() {
        state.map = L.map('map', {
            center: [20, 0],
            zoom: 2,
            minZoom: 2,
            maxBounds: [[-85, -180], [85, 180]],
            worldCopyJump: true,
            zoomControl: false
        });

        L.control.zoom({ position: 'bottomright' }).addTo(state.map);

        updateMapTiles();

        // Click Handler
        state.map.on('click', (e) => {
            if (!state.gameActive || state.playerMarker) return;
            handleGuess(e.latlng);
        });
    }

    function updateMapTiles() {
        if (!state.map) return;
        if (state.mapTileLayer) state.map.removeLayer(state.mapTileLayer);

        const diff = state.difficulty;
        let url = '';
        let attribution = '';
        let options = {};

        if (diff === "Fácil") {
            // Con referencias (nombres de ciudades/países). OSM no pide API key.
            url = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
            attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
            options = { maxZoom: 19 };
            document.body.setAttribute('data-map-style', 'osm');
        } else if (diff === "Medio") {
            // Relieve físico sin etiquetas. Esri corta el detalle nativo en zoom 8.
            url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';
            attribution = 'Tiles &copy; Esri &mdash; Source: US National Park Service';
            options = { maxNativeZoom: 8, maxZoom: 12 };
            document.body.setAttribute('data-map-style', 'physical');
        } else {
            // Difícil: satélite sin etiquetas, usable a zoom alto.
            url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
            attribution = 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';
            options = { maxZoom: 18 };
            document.body.setAttribute('data-map-style', 'imagery');
        }

        state.mapTileLayer = L.tileLayer(url, Object.assign({ attribution: attribution }, options)).addTo(state.map);
    }

    /**
     * LOGIC
     */
    function startGame() {
        if (!dataReady || !LOCATIONS.length) {
            return alert("La base de ubicaciones todavía se está cargando. Probá de nuevo.");
        }
        const nameInput = document.getElementById('player-name').value.trim();
        if (!nameInput) return alert("Por favor, introduce tu nombre.");

        state.playerName = nameInput;
        state.roundsTotal = parseInt(document.getElementById('game-rounds').value);
        state.category = document.getElementById('config-category').value;
        state.difficulty = document.getElementById('config-difficulty').value;
        
        state.totalScore = 0;
        state.currentRound = 0;
        state.usedLocations = [];
        
        showScreen('game-screen');
        if (!state.map) {
            initMap();
        } else {
            updateMapTiles();
        }
        
        nextRound();
    }

    function nextRound() {
        closeModals();
        state.currentRound++;
        
        if (state.currentRound > state.roundsTotal) {
            finishGame();
            return;
        }

        // Reset UI
        document.getElementById('current-round').innerText = `${state.currentRound}/${state.roundsTotal}`;
        document.getElementById('total-score').innerText = Math.round(state.totalScore);
        clearMapRound();

        // Pick Location: sin repeticiones en la partida; prioriza cat+diff, luego cat, nunca cruza categoría elegida
        const unused = (list) => list.filter(l => !state.usedLocations.includes(l.name));
        const inCat = (l) => state.category === "Todas" || l.cat === state.category;
        let pool = unused(LOCATIONS.filter(l => inCat(l) && l.diff === state.difficulty));
        if (pool.length === 0) {
            pool = unused(LOCATIONS.filter(inCat));
        }
        if (pool.length === 0) {
            // Agotado el pool de la categoría: reinicia usados de esa categoría y sigue
            const catNames = new Set(LOCATIONS.filter(inCat).map(l => l.name));
            state.usedLocations = state.usedLocations.filter(n => !catNames.has(n));
            pool = unused(LOCATIONS.filter(l => inCat(l) && l.diff === state.difficulty));
            if (pool.length === 0) pool = unused(LOCATIONS.filter(inCat));
        }
        if (pool.length === 0) {
            alert("No hay ubicaciones disponibles para esta modalidad.");
            finishGame();
            return;
        }
        state.currentTarget = pool[Math.floor(Math.random() * pool.length)];
        state.usedLocations.push(state.currentTarget.name);
        
        document.getElementById('target-location').innerText = state.currentTarget.name;

        // Timer
        startTimer();
        state.gameActive = true;
        state.map.setView([20, 0], 2);
    }

    function startTimer() {
        clearInterval(state.timerInterval);
        state.timer = 0;
        updateTimerUI();
        state.timerInterval = setInterval(() => {
            state.timer++;
            updateTimerUI();
            if (state.timer >= 60) {
                handleGuess(null); // Timeout
            }
        }, 1000);
    }

    function updateTimerUI() {
        const seg = state.timer % 60;
        document.getElementById('game-timer').innerText = `00:${seg.toString().padStart(2, '0')}`;
    }

    function handleGuess(latlng) {
        state.gameActive = false;
        clearInterval(state.timerInterval);
        
        const target = L.latLng(state.currentTarget.lat, state.currentTarget.lng);
        let distance = 0;
        let ptsAcc = 0;
        let ptsSpeed = 0;

        if (latlng) {
            // Calculate distance (Haversine via Leaflet)
            distance = state.map.distance(latlng, target) / 1000; // a km
            
            // Precision Points: max(0, 10000 * (1 - dist / 20000))
            ptsAcc = Math.max(0, 10000 * (1 - distance / 20000));
            
            // Speed Points: max(0, 10000 * (1 - tiempo / 60))
            ptsSpeed = Math.max(0, 10000 * (1 - state.timer / 60));

            // Show on map
            state.playerMarker = L.marker(latlng).addTo(state.map).bindPopup("Tu elección").openPopup();
            state.targetMarker = L.marker(target, { 
                icon: L.divIcon({ className: '', html: '📍', iconSize: [30, 30] }) 
            }).addTo(state.map).bindPopup(state.currentTarget.name).openPopup();
            
            state.connectingLine = L.polyline([latlng, target], { className: 'line-correct' }).addTo(state.map);
            
            // Fit bounds to show both
            state.map.fitBounds(L.latLngBounds([latlng, target]), { padding: [50, 50] });

            if (window.navigator.vibrate) window.navigator.vibrate(50);
        } else {
            // Timeout or Give Up
            distance = 20000;
            ptsAcc = 0;
            ptsSpeed = 0;
            state.targetMarker = L.marker(target).addTo(state.map).bindPopup("Era aquí: " + state.currentTarget.name).openPopup();
            state.map.setView(target, 5);
        }

        const roundTotal = Math.round((ptsAcc + ptsSpeed) / 2);
        state.totalScore += roundTotal;

        // Feedback Modal
        document.getElementById('res-dist').innerText = latlng ? `${distance.toFixed(2)} km` : "N/A (Fuera de tiempo)";
        document.getElementById('res-pts-acc').innerText = Math.round(ptsAcc);
        document.getElementById('res-pts-speed').innerText = Math.round(ptsSpeed);
        document.getElementById('res-pts-total').innerText = roundTotal;
        document.getElementById('round-title').innerText = getFeedbackMessage(ptsAcc);
        
        setTimeout(() => {
            document.getElementById('round-modal').classList.add('active');
        }, 1000);
    }

    function getFeedbackMessage(pts) {
        if (pts > 9500) return "¡Increíble! ¿Vives ahí?";
        if (pts > 8000) return "¡Excelente precisión!";
        if (pts > 5000) return "¡Nada mal!";
        return "¡Sigue intentando!";
    }

    function giveUp() {
        if (!state.gameActive) return;
        handleGuess(null);
    }

    function finishGame() {
        document.getElementById('final-total-score').innerText = Math.round(state.totalScore);
        document.getElementById('final-modal').classList.add('active');
        saveScore();
    }

    function saveScore() {
        let ranking = (typeof FTLUtils !== 'undefined')
            ? FTLUtils.loadRanking()
            : JSON.parse(localStorage.getItem('ftl_ranking') || '[]');
        ranking.push({
            name: state.playerName,
            score: Math.round(state.totalScore),
            diff: state.difficulty,
            cat: state.category,
            rounds: state.roundsTotal,
            date: new Date().toLocaleDateString()
        });
        if (typeof FTLUtils !== 'undefined') {
            FTLUtils.saveRanking(ranking, { syncFile: true, downloadFallback: false }).then((result) => {
                if (result === 'written') console.log('[FTL] records.js sincronizado al pendrive.');
                else console.info('[FTL] Ranking en localStorage. Vinculá la carpeta desde Admin para persistir en el USB.');
            });
        } else {
            ranking.sort((a, b) => b.score - a.score);
            ranking = ranking.slice(0, 10);
            localStorage.setItem('ftl_ranking', JSON.stringify(ranking));
        }
    }

    async function syncRecordsJS(ranking) {
        if (typeof FTLUtils !== 'undefined') {
            return FTLUtils.syncRecordsToPendrive(ranking, { downloadFallback: false });
        }
        return 'cached';
    }

    /**
     * UI HELPERS
     */
    function showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }

    function toggleSidebar() {
        document.querySelector('.sidebar').classList.toggle('active');
        document.querySelector('.overlay').classList.toggle('active');
    }

    function closeModals() {
        document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));
    }

    function clearMapRound() {
        if (state.playerMarker) state.map.removeLayer(state.playerMarker);
        if (state.targetMarker) state.map.removeLayer(state.targetMarker);
        if (state.connectingLine) state.map.removeLayer(state.connectingLine);
        state.playerMarker = null;
        state.targetMarker = null;
        state.connectingLine = null;
    }

    function toggleTheme() {
        const body = document.body;
        const current = body.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        body.setAttribute('data-theme', next);
        updateMapTiles();
    }

    function showRanking() {
        const ranking = (typeof FTLUtils !== 'undefined')
            ? FTLUtils.loadRanking()
            : JSON.parse(localStorage.getItem('ftl_ranking') || '[]');
        const tbody = document.getElementById('ranking-body');
        const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
        tbody.innerHTML = ranking.map((r, i) => `
            <tr>
                <td>${i+1}</td>
                <td>${esc(r.name)}</td>
                <td>${esc(r.score)}</td>
                <td>${esc(r.diff)}</td>
                <td>${esc(r.cat || '-')}</td>
                <td>${esc(r.rounds || '-')}</td>
            </tr>
        `).join('');
        document.getElementById('ranking-modal').classList.add('active');
    }

    function resetGame() {
        closeModals();
        showScreen('welcome-screen');
        // El nombre se mantiene en el input automáticamente al no recargar
    }

    function showInstructions() {
        document.getElementById('instructions-modal').classList.add('active');
    }

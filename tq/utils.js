/**
 * Tutti Quanti - Utilities
 * Persistencia portable: archivos del pendrive (db.js / records.js) + cache localStorage.
 */

const Utils = {
    STORAGE_DB: 'tq_db',
    STORAGE_RANKING: 'tq_ranking',

    stampMeta(data) {
        if (!data || typeof data !== 'object') return data;
        data._meta = {
            updatedAt: Date.now(),
            words: Array.isArray(data.palabras) ? data.palabras.length : 0,
            portable: true
        };
        return data;
    },

    getUpdatedAt(data) {
        if (!data) return 0;
        return (data._meta && data._meta.updatedAt) || 0;
    },

    fingerprint(data) {
        if (!data) return '';
        const words = Array.isArray(data.palabras) ? data.palabras.length : 0;
        const hist = Array.isArray(data.historial_puntuaciones) ? data.historial_puntuaciones.length : 0;
        const cats = Array.isArray(data.subcategorias) ? data.subcategorias.length : 0;
        return `${words}:${hist}:${cats}`;
    },

    /**
     * Elige la DB más reciente entre archivo del USB (db.js) y cache del navegador.
     * Así al llevar el pendrive a otra PC ganan los archivos; en la misma PC ganan ediciones locales no exportadas.
     */
    pickNewerDB(fileDB, localDB) {
        if (!fileDB && !localDB) return null;
        if (!fileDB) return localDB;
        if (!localDB) return fileDB;

        const fileTs = this.getUpdatedAt(fileDB);
        const localTs = this.getUpdatedAt(localDB);
        const fileWords = fileDB.palabras ? fileDB.palabras.length : 0;
        const localWords = localDB.palabras ? localDB.palabras.length : 0;

        // Cache local sin _meta pero con más palabras: ediciones previas no sincronizadas
        if (!localTs && localWords > fileWords) return localDB;

        // Ambos con timestamp: gana el más reciente (USB actualizado vs sesión local)
        if (fileTs && localTs) {
            if (fileTs > localTs) return fileDB;
            if (localTs > fileTs) return localDB;
        } else if (fileTs && !localTs) {
            return fileDB;
        } else if (localTs && !fileTs) {
            return localDB;
        }

        // Sin timestamps útiles: preferir la que tenga más palabras
        if (localWords > fileWords) return localDB;
        if (fileWords > localWords) return fileDB;

        return localDB;
    },

    async loadDB() {
        console.log('[TQ] Cargando base de datos...');

        let localDB = null;
        // En web: no usar cache localStorage de la DB (demasiado grande)
        if (!(typeof window !== 'undefined' && window.MOROGAMES_IS_WEB)) {
            const localRaw = localStorage.getItem(this.STORAGE_DB);
            if (localRaw) {
                try {
                    localDB = JSON.parse(localRaw);
                } catch (e) {
                    console.error('[TQ] localStorage corrupto, se ignora.', e);
                }
            }
        } else {
            try { localStorage.removeItem(this.STORAGE_DB); } catch (e) { /* ignore */ }
        }

        let fileDB = null;
        if (window.TQ_DATABASE) {
            fileDB = window.TQ_DATABASE;
            console.log('[TQ] db.js en memoria OK');
        } else {
            try {
                const response = await fetch('db.json');
                if (response.ok) {
                    fileDB = await response.json();
                    console.log('[TQ] db.json vía fetch OK');
                }
            } catch (e) {
                console.warn('[TQ] fetch db.json no disponible (normal en file://).', e.message || e);
            }
        }

        const chosen = this.pickNewerDB(fileDB, localDB);
        if (!chosen) {
            console.error('[TQ] No hay base de datos disponible.');
            return null;
        }

        const source = chosen === localDB && localDB !== fileDB ? 'localStorage' : 'archivo (db.js/db.json)';
        console.log(`[TQ] Usando DB desde: ${source} (${chosen.palabras ? chosen.palabras.length : 0} palabras)`);
        if (!(typeof window !== 'undefined' && window.MOROGAMES_IS_WEB)) {
            this.saveToLocal(chosen);
        }
        return chosen;
    },

    saveToLocal(data) {
        // En web no cachear la DB completa (~2.8MB) — evita cuota de localStorage
        if (typeof window !== 'undefined' && window.MOROGAMES_IS_WEB) {
            try {
                localStorage.removeItem(this.STORAGE_DB);
            } catch (e) { /* ignore */ }
            return;
        }
        try {
            localStorage.setItem(this.STORAGE_DB, JSON.stringify(data));
        } catch (e) {
            console.error('[TQ] No se pudo guardar en localStorage (¿cuota llena?).', e);
            throw e;
        }
    },

    async saveDB(data, options = {}) {
        this.stampMeta(data);
        this.saveToLocal(data);

        const { syncFile = false, downloadFallback = false } = options;
        if (syncFile) {
            const ok = await this.syncDBToPendrive(data);
            if (!ok && (downloadFallback || (typeof window !== 'undefined' && window.MOROGAMES_IS_WEB))) {
                this.exportDBJS(data);
                return 'downloaded';
            }
            return ok ? 'written' : 'cached';
        }
        return true;
    },

    toDBJS(data) {
        const stamped = this.stampMeta(JSON.parse(JSON.stringify(data)));
        return `window.TQ_DATABASE = ${JSON.stringify(stamped, null, 2)};\n`;
    },

    async syncDBToPendrive(data) {
        const jsContent = this.toDBJS(data);
        if (typeof writeRelativeFile === 'function') {
            const ok = await writeRelativeFile('db.js', jsContent);
            if (ok) return true;
        }
        return false;
    },

    exportJSON(data, filename = 'tutti_quanti_backup.json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        this._downloadBlob(blob, filename);
    },

    exportDBJS(data, filename = 'db.js') {
        const blob = new Blob([this.toDBJS(data)], { type: 'text/javascript' });
        this._downloadBlob(blob, filename);
    },

    toRecordsJS(ranking) {
        return `window.tqRecords = {\n  "records": ${JSON.stringify(ranking, null, 4)}\n};\n`;
    },

    async syncRecordsToPendrive(ranking, { downloadFallback = false } = {}) {
        const jsContent = this.toRecordsJS(ranking);
        if (typeof writeRelativeFile === 'function') {
            const ok = await writeRelativeFile('records.js', jsContent);
            if (ok) return 'written';
        }
        if (downloadFallback) {
            this._downloadBlob(new Blob([jsContent], { type: 'text/javascript' }), 'records.js');
            return 'downloaded';
        }
        return 'cached';
    },

    /**
     * Ranking portable: une records.js (USB) + localStorage y deja top 10.
     */
    loadRanking() {
        let fromFile = [];
        if (window.tqRecords && Array.isArray(window.tqRecords.records)) {
            fromFile = window.tqRecords.records;
        }

        let fromLocal = [];
        try {
            fromLocal = JSON.parse(localStorage.getItem(this.STORAGE_RANKING) || '[]');
            if (!Array.isArray(fromLocal)) fromLocal = [];
        } catch (e) {
            fromLocal = [];
        }

        const merged = this.mergeRankings(fromFile, fromLocal);
        localStorage.setItem(this.STORAGE_RANKING, JSON.stringify(merged));
        return merged;
    },

    mergeRankings(a, b) {
        const keyOf = (r) => `${(r.name || '').toLowerCase()}|${r.score}|${r.date || ''}`;
        const map = new Map();
        [...(a || []), ...(b || [])].forEach((r) => {
            if (!r || typeof r.score !== 'number') return;
            map.set(keyOf(r), r);
        });
        return Array.from(map.values())
            .sort((x, y) => y.score - x.score)
            .slice(0, 10);
    },

    saveRanking(ranking) {
        const top = (ranking || []).slice(0, 10);
        localStorage.setItem(this.STORAGE_RANKING, JSON.stringify(top));
        return top;
    },

    async importJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    resolve(JSON.parse(e.target.result));
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    },

    _downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    normalize(str) {
        return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    },

    /** Solo una palabra: sin espacios, guiones ni barras (regla Tutti Quanti portable). */
    isSingleWord(str) {
        return !!str && !/[\s\-–—/]/.test(String(str).trim());
    },

    letterOf(word) {
        const n = this.normalize(word).toUpperCase();
        return n.charAt(0);
    },

    levenshtein(a, b) {
        const matrix = [];
        for (let i = 0; i <= b.length; i++) matrix[i] = [i];
        for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

        for (let i = 1; i <= b.length; i++) {
            for (let j = 1; j <= a.length; j++) {
                if (b.charAt(i - 1) === a.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        return matrix[b.length][a.length];
    },

    applyStyles(config) {
        if (!config) return;
        const root = document.documentElement;
        root.style.setProperty('--primary-color', config.colores_primario);
        root.style.setProperty('--secondary-color', config.colores_secundario);
        root.style.setProperty('--background-color', config.colores_fondo);
        root.style.setProperty('--text-color', config.colores_texto);
        root.style.setProperty('--magenta', config.colores_magenta);
        root.style.setProperty('--font-main', config.fuente_principal || "'Segoe UI', system-ui, sans-serif");
        document.body.style.fontFamily = config.fuente_principal || "'Segoe UI', system-ui, sans-serif";
    },

    /** Detecta si se abrió desde el hub MoroGames (carpeta padre). */
    isInsideHub() {
        try {
            return /\/(tq)\/?$/i.test(location.pathname.replace(/\\/g, '/').replace(/\/[^/]*$/, '')) ||
                document.querySelector('a.btn-home-floating[data-hub]');
        } catch (e) {
            return false;
        }
    }
};

window.Utils = Utils;

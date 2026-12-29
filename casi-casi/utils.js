/**
 * Casi-Casi - Utilities
 * Persistencia portable: archivos del pendrive (db.js / records.js) + cache localStorage.
 */

const CasiCasiUtils = {
    STORAGE_DB: 'casi_casi_db',
    STORAGE_SCORES: 'casi_casi_scores',
    MODES: ['fixed-10', 'collector', 'plusminus'],

    emptyScores() {
        return { 'fixed-10': [], 'collector': [], 'plusminus': [] };
    },

    stampMeta(data) {
        if (!data || typeof data !== 'object') return data;
        data._meta = {
            updatedAt: Date.now(),
            preguntas: Array.isArray(data.preguntas) ? data.preguntas.length : 0,
            portable: true
        };
        return data;
    },

    getUpdatedAt(data) {
        if (!data) return 0;
        return (data._meta && data._meta.updatedAt) || 0;
    },

    pickNewerDB(fileDB, localDB) {
        if (!fileDB && !localDB) return null;
        if (!fileDB) return localDB;
        if (!localDB) return fileDB;

        const fileTs = this.getUpdatedAt(fileDB);
        const localTs = this.getUpdatedAt(localDB);
        const fileN = fileDB.preguntas ? fileDB.preguntas.length : 0;
        const localN = localDB.preguntas ? localDB.preguntas.length : 0;

        if (fileTs && localTs) {
            if (fileTs > localTs) return fileDB;
            if (localTs > fileTs) return localDB;
        } else if (fileTs && !localTs) {
            return fileDB;
        } else if (localTs && !fileTs) {
            return localDB;
        }
        if (!localTs && localN > fileN) return localDB;
        if (localN > fileN) return localDB;
        if (fileN > localN) return fileDB;
        return localDB;
    },

    async loadDB() {
        let localDB = null;
        const localRaw = localStorage.getItem(this.STORAGE_DB);
        if (localRaw) {
            try { localDB = JSON.parse(localRaw); } catch (e) {
                console.error('[CC] localStorage DB corrupto, se ignora.', e);
            }
        }

        let fileDB = null;
        if (window.casiCasiDB) {
            fileDB = window.casiCasiDB;
            console.log('[CC] db.js en memoria OK');
        } else {
            try {
                const response = await fetch('database.json');
                if (response.ok) {
                    fileDB = await response.json();
                    console.log('[CC] database.json via fetch OK');
                }
            } catch (e) {
                console.warn('[CC] fetch database.json no disponible (normal en file://).');
            }
        }

        const chosen = this.pickNewerDB(fileDB, localDB);
        if (!chosen) {
            console.error('[CC] No hay base de datos disponible.');
            return null;
        }

        const source = chosen === localDB && localDB !== fileDB ? 'localStorage' : 'archivo USB (db.js)';
        const n = chosen.preguntas ? chosen.preguntas.length : 0;
        console.log('[CC] Usando DB desde: ' + source + ' (' + n + ' preguntas)');
        this.saveDBToLocal(chosen);
        return chosen;
    },

    saveDBToLocal(data) {
        localStorage.setItem(this.STORAGE_DB, JSON.stringify(data));
    },

    toDBJS(data) {
        const stamped = this.stampMeta(JSON.parse(JSON.stringify(data)));
        return 'window.casiCasiDB = ' + JSON.stringify(stamped, null, 2) + ';\n';
    },

    async syncDBToPendrive(data) {
        const jsContent = this.toDBJS(data);
        if (typeof writeRelativeFile === 'function') {
            const ok = await writeRelativeFile('db.js', jsContent);
            if (ok) return true;
        }
        return false;
    },

    async saveDB(data, options = {}) {
        this.stampMeta(data);
        this.saveDBToLocal(data);
        const syncFile = options.syncFile || false;
        const downloadFallback = options.downloadFallback || false;
        if (syncFile) {
            const ok = await this.syncDBToPendrive(data);
            if (!ok && downloadFallback) {
                this._downloadBlob(new Blob([this.toDBJS(data)], { type: 'text/javascript' }), 'db.js');
                return 'downloaded';
            }
            return ok ? 'written' : 'cached';
        }
        return 'cached';
    },

    scoreKey(mode, r) {
        if (!r) return '';
        const name = (r.name || '').toLowerCase();
        if (mode === 'collector') {
            return name + '|' + r.questions + '|' + r.time + '|' + (r.date || '');
        }
        return name + '|' + r.score + '|' + (r.date || '');
    },

    sortMode(mode, list) {
        const arr = (list || []).slice();
        if (mode === 'collector') {
            arr.sort(function (a, b) {
                if (a.questions !== b.questions) return a.questions - b.questions;
                return a.time - b.time;
            });
        } else {
            arr.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
        }
        return arr.slice(0, 5);
    },

    mergeScores(a, b) {
        const out = this.emptyScores();
        const self = this;
        this.MODES.forEach(function (mode) {
            const map = new Map();
            const left = (a && a[mode]) || [];
            const right = (b && b[mode]) || [];
            left.concat(right).forEach(function (r) {
                if (!r) return;
                if (mode === 'collector') {
                    if (typeof r.questions !== 'number') return;
                } else if (typeof r.score !== 'number') {
                    return;
                }
                map.set(self.scoreKey(mode, r), r);
            });
            out[mode] = self.sortMode(mode, Array.from(map.values()));
        });
        return out;
    },

    loadScores() {
        let fromFile = this.emptyScores();
        if (window.casiCasiRecords && typeof window.casiCasiRecords === 'object') {
            fromFile = this.mergeScores(window.casiCasiRecords, this.emptyScores());
        }

        let fromLocal = this.emptyScores();
        try {
            const raw = localStorage.getItem(this.STORAGE_SCORES);
            if (raw) fromLocal = JSON.parse(raw);
        } catch (e) {
            fromLocal = this.emptyScores();
        }

        const merged = this.mergeScores(fromFile, fromLocal);
        localStorage.setItem(this.STORAGE_SCORES, JSON.stringify(merged));
        return merged;
    },

    saveScoresLocal(scores) {
        localStorage.setItem(this.STORAGE_SCORES, JSON.stringify(scores));
    },

    toRecordsJS(scores) {
        return 'window.casiCasiRecords = ' + JSON.stringify(scores, null, 4) + ';\n';
    },

    async syncRecordsToPendrive(scores, options) {
        options = options || {};
        const downloadFallback = !!options.downloadFallback;
        const jsContent = this.toRecordsJS(scores);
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

    async saveScores(scores, options) {
        options = options || {};
        const syncFile = options.syncFile !== false;
        const downloadFallback = !!options.downloadFallback;
        const cleaned = this.mergeScores(scores, this.emptyScores());
        this.saveScoresLocal(cleaned);
        if (syncFile) {
            return await this.syncRecordsToPendrive(cleaned, { downloadFallback: downloadFallback });
        }
        return 'cached';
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

    exportDBJSON(data, filename) {
        filename = filename || 'database.json';
        this._downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), filename);
    },

    exportScoresJSON(scores, filename) {
        filename = filename || 'records.json';
        this._downloadBlob(new Blob([JSON.stringify(scores, null, 2)], { type: 'application/json' }), filename);
    }
};

window.CasiCasiUtils = CasiCasiUtils;
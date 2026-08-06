/**
 * Find The Location - Utilities
 * Persistencia portable: db.js / records.js + cache localStorage.
 */
const FTLUtils = {
    STORAGE_LOCATIONS: 'ftl_locations',
    STORAGE_RANKING: 'ftl_ranking',

    stampMeta(data) {
        if (!data || typeof data !== 'object') return data;
        const n = Array.isArray(data.locations) ? data.locations.length : 0;
        data._meta = { updatedAt: Date.now(), locations: n, portable: true };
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
        const fileN = fileDB.locations ? fileDB.locations.length : 0;
        const localN = localDB.locations ? localDB.locations.length : 0;
        // Prefer USB seed when it is substantially larger (dataset expansions)
        if (fileN >= localN + 20) return fileDB;
        if (!localTs && localN > fileN) return localDB;
        if (fileTs && localTs) {
            if (fileTs > localTs) return fileDB;
            if (localTs > fileTs) return localDB;
        } else if (fileTs && !localTs) {
            return fileDB;
        } else if (localTs && !fileTs) {
            return localDB;
        }
        if (localN > fileN) return localDB;
        if (fileN > localN) return fileDB;
        return localDB;
    },

    locationsToDB(list) {
        return this.stampMeta({ locations: Array.isArray(list) ? list : [] });
    },

    async loadDB() {
        let localDB = null;
        const raw = localStorage.getItem(this.STORAGE_LOCATIONS);
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) localDB = { locations: parsed, _meta: { updatedAt: 0, locations: parsed.length } };
                else if (parsed && Array.isArray(parsed.locations)) localDB = parsed;
            } catch (e) {
                console.error('[FTL] localStorage locations corrupto', e);
            }
        }

        let fileDB = null;
        if (window.ftlDB && Array.isArray(window.ftlDB.locations)) {
            fileDB = window.ftlDB;
            console.log('[FTL] db.js en memoria OK');
        }

        const chosen = this.pickNewerDB(fileDB, localDB);
        if (!chosen || !Array.isArray(chosen.locations) || !chosen.locations.length) {
            console.error('[FTL] No hay ubicaciones disponibles');
            return { locations: [] };
        }
        const n = chosen.locations.length;
        const source = chosen === localDB && localDB !== fileDB ? 'localStorage' : 'archivo USB (db.js)';
        console.log('[FTL] Usando DB desde: ' + source + ' (' + n + ' ubicaciones)');
        this.saveLocationsLocal(chosen.locations);
        return chosen;
    },

    saveLocationsLocal(list) {
        localStorage.setItem(this.STORAGE_LOCATIONS, JSON.stringify(list));
    },

    toDBJS(data) {
        const stamped = this.stampMeta(JSON.parse(JSON.stringify(data)));
        return 'window.ftlDB = ' + JSON.stringify(stamped, null, 2) + ';\n';
    },

    async syncDBToPendrive(data) {
        const jsContent = this.toDBJS(data);
        if (typeof writeRelativeFile === 'function') {
            const ok = await writeRelativeFile('db.js', jsContent);
            if (ok) return true;
        }
        return false;
    },

    async saveDB(locations, options) {
        options = options || {};
        const data = this.locationsToDB(locations);
        this.saveLocationsLocal(data.locations);
        if (options.syncFile) {
            const ok = await this.syncDBToPendrive(data);
            if (!ok && options.downloadFallback) {
                this._downloadBlob(new Blob([this.toDBJS(data)], { type: 'text/javascript' }), 'db.js');
                return 'downloaded';
            }
            return ok ? 'written' : 'cached';
        }
        return 'cached';
    },

    rankKey(r) {
        if (!r) return '';
        return (r.name || '').toLowerCase() + '|' + r.score + '|' + (r.date || '') + '|' + (r.diff || '') + '|' + (r.cat || '');
    },

    mergeRankings(a, b) {
        const map = new Map();
        [].concat(a || [], b || []).forEach((r) => {
            if (!r || typeof r.score !== 'number') return;
            map.set(this.rankKey(r), r);
        });
        return Array.from(map.values()).sort((x, y) => y.score - x.score).slice(0, 10);
    },

    loadRanking() {
        let fromFile = [];
        if (window.ftlRecords) {
            if (Array.isArray(window.ftlRecords)) fromFile = window.ftlRecords;
            else if (Array.isArray(window.ftlRecords.records)) fromFile = window.ftlRecords.records;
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

    toRecordsJS(ranking) {
        return 'window.ftlRecords = {\n  "records": ' + JSON.stringify(ranking, null, 4) + '\n};\n';
    },

    async syncRecordsToPendrive(ranking, options) {
        options = options || {};
        const jsContent = this.toRecordsJS(ranking);
        if (typeof writeRelativeFile === 'function') {
            const ok = await writeRelativeFile('records.js', jsContent);
            if (ok) return 'written';
        }
        if (options.downloadFallback) {
            this._downloadBlob(new Blob([jsContent], { type: 'text/javascript' }), 'records.js');
            return 'downloaded';
        }
        return 'cached';
    },

    async saveRanking(ranking, options) {
        options = options || {};
        const cleaned = this.mergeRankings(ranking, []);
        localStorage.setItem(this.STORAGE_RANKING, JSON.stringify(cleaned));
        if (options.syncFile !== false) {
            return await this.syncRecordsToPendrive(cleaned, { downloadFallback: !!options.downloadFallback });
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
    }
};

window.FTLUtils = FTLUtils;

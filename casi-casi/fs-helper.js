/**
 * Casi-Casi - File System Helper (portable / pendrive)
 * Vincula la carpeta del juego y escribe records.js / db.js en el USB.
 * Requiere Chrome/Edge y permiso explícito (File System Access API).
 */
(function () {
    const DB_NAME = 'casi_casi_portable_fs_db';
    const STORE_NAME = 'handles';
    const KEY_NAME = 'casi_casi_root_dir';

    function openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME);
                }
            };
            request.onsuccess = (e) => resolve(e.target.result);
            request.onerror = (e) => reject(e.target.error);
        });
    }

    async function storeRootHandle(handle) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            const req = store.put(handle, KEY_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    }

    async function getRootHandle() {
        try {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readonly');
                const store = tx.objectStore(STORE_NAME);
                const req = store.get(KEY_NAME);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        } catch (e) {
            console.error('IndexedDB error:', e);
            return null;
        }
    }

    async function verifyPermission(fileHandle, readWrite) {
        const options = {};
        if (readWrite) options.mode = 'readwrite';
        try {
            if ((await fileHandle.queryPermission(options)) === 'granted') return true;
            if ((await fileHandle.requestPermission(options)) === 'granted') return true;
        } catch (e) {
            console.error('Error al verificar permisos:', e);
        }
        return false;
    }

    async function selectRootDirectory() {
        if (!('showDirectoryPicker' in window)) {
            throw new Error('Este navegador no soporta vincular carpetas. Usá Chrome o Edge.');
        }
        const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        await storeRootHandle(handle);
        return handle;
    }

    async function removeRootDirectory() {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            const req = store.delete(KEY_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    }

    async function isRootLinked() {
        const handle = await getRootHandle();
        return !!handle;
    }

    async function writeRelativeFile(relativePath, content) {
        try {
            const rootHandle = await getRootHandle();
            if (!rootHandle) {
                console.warn('[CC FS] Carpeta del pendrive no vinculada.');
                return false;
            }

            const hasPermission = await verifyPermission(rootHandle, true);
            if (!hasPermission) {
                console.warn('[CC FS] Permisos denegados.');
                return false;
            }

            let path = relativePath.replace(/^casi-casi\//, '');
            const parts = path.split('/').filter(Boolean);
            let currentHandle = rootHandle;

            for (let i = 0; i < parts.length - 1; i++) {
                currentHandle = await currentHandle.getDirectoryHandle(parts[i], { create: true });
            }

            const fileHandle = await currentHandle.getFileHandle(parts[parts.length - 1], { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(content);
            await writable.close();
            console.log(`[CC FS] Guardado: ${path}`);
            return true;
        } catch (e) {
            console.error(`[CC FS] Error escribiendo ${relativePath}:`, e);
            return false;
        }
    }

    window.selectRootDirectory = selectRootDirectory;
    window.removeRootDirectory = removeRootDirectory;
    window.writeRelativeFile = writeRelativeFile;
    window.isRootLinked = isRootLinked;
    window.getCasiCasiRootHandle = getRootHandle;
})();

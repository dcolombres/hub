/**
 * Tutti Quanti - File System Helper (portable / pendrive)
 * Vincula la carpeta de la SPA y escribe records.js / db.js en el USB.
 * Requiere Chrome/Edge y permiso explícito del usuario (File System Access API).
 */
(function () {
    const DB_NAME = 'tq_portable_fs_db';
    const STORE_NAME = 'handles';
    const KEY_NAME = 'tq_root_dir';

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

    /**
     * Escribe un archivo relativo a la carpeta vinculada de Tutti Quanti.
     * Ej: writeRelativeFile('records.js', content)
     *     writeRelativeFile('db.js', content)
     */
    async function writeRelativeFile(relativePath, content) {
        try {
            const rootHandle = await getRootHandle();
            if (!rootHandle) {
                console.warn('[TQ FS] Carpeta del pendrive no vinculada.');
                return false;
            }

            const hasPermission = await verifyPermission(rootHandle, true);
            if (!hasPermission) {
                console.warn('[TQ FS] Permisos denegados.');
                return false;
            }

            // Si el path empieza con "tq/", quitarlo (compatibilidad con hub MoroGames)
            let path = relativePath.replace(/^tq\//, '');
            const parts = path.split('/').filter(Boolean);
            let currentHandle = rootHandle;

            for (let i = 0; i < parts.length - 1; i++) {
                currentHandle = await currentHandle.getDirectoryHandle(parts[i], { create: true });
            }

            const fileHandle = await currentHandle.getFileHandle(parts[parts.length - 1], { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(content);
            await writable.close();
            console.log(`[TQ FS] Guardado: ${path}`);
            return true;
        } catch (e) {
            console.error(`[TQ FS] Error escribiendo ${relativePath}:`, e);
            return false;
        }
    }

    window.selectRootDirectory = selectRootDirectory;
    window.removeRootDirectory = removeRootDirectory;
    window.writeRelativeFile = writeRelativeFile;
    window.isRootLinked = isRootLinked;
    window.getTQRootHandle = getRootHandle;
})();

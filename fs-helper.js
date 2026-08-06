// fs-helper.js - Utilidad para sincronizar archivos locales en el Hub y Juegos de MOROGAMES
const DB_NAME = 'morogames_fs_db';
const STORE_NAME = 'handles';
const KEY_NAME = 'root_dir';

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
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.error("IndexedDB error:", e);
        return null;
    }
}

async function verifyPermission(fileHandle, readWrite) {
    const options = {};
    if (readWrite) {
        options.mode = 'readwrite';
    }
    try {
        if ((await fileHandle.queryPermission(options)) === 'granted') {
            return true;
        }
        if ((await fileHandle.requestPermission(options)) === 'granted') {
            return true;
        }
    } catch (e) {
        console.error("Error al verificar permisos:", e);
    }
    return false;
}

// Registra la carpeta del proyecto en IndexedDB
async function selectRootDirectory() {
    try {
        const handle = await window.showDirectoryPicker();
        await storeRootHandle(handle);
        return handle;
    } catch (e) {
        console.error("Error seleccionando directorio raíz:", e);
        throw e;
    }
}

// Elimina el enlace a la carpeta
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

// Escribe un archivo relativo a la carpeta raíz de MOROGAMES
async function writeRelativeFile(relativePath, content) {
    try {
        const rootHandle = await getRootHandle();
        if (!rootHandle) {
            console.warn("Directorio raíz no enlazado en IndexedDB.");
            return false;
        }

        // Verificar o solicitar permisos de escritura al usuario
        const hasPermission = await verifyPermission(rootHandle, true);
        if (!hasPermission) {
            console.warn("Permisos denegados para el directorio raíz.");
            return false;
        }

        const parts = relativePath.split('/');
        let currentHandle = rootHandle;

        // Navegar directorios intermedios
        for (let i = 0; i < parts.length - 1; i++) {
            currentHandle = await currentHandle.getDirectoryHandle(parts[i], { create: true });
        }

        // Crear/abrir archivo
        const fileHandle = await currentHandle.getFileHandle(parts[parts.length - 1], { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
        console.log(`[Auto-guardado] ${relativePath} guardado correctamente.`);
        return true;
    } catch (e) {
        console.error(`[Auto-guardado] Error al escribir en ${relativePath}:`, e);
        return false;
    }
}

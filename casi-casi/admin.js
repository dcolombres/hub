const STORAGE_KEY = "casi_casi_db";
const ADMIN_PASS = (window.MoroGamesAdmin && window.MoroGamesAdmin.checkPass) ? null : "admin";

let db = { preguntas: [] };

// DOM Elements
const loginSection = document.getElementById('login-section');
const adminPanel = document.getElementById('admin-panel');
const adminPassInput = document.getElementById('admin-pass');
const loginBtn = document.getElementById('login-btn');
const questionsList = document.getElementById('questions-list');
const dbStats = document.getElementById('db-stats');
const searchInput = document.getElementById('search-q');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editType = document.getElementById('edit-type');

// Initialization
window.onload = async () => {
    setupHeaderActions();
    setupPortableBackupUI();
    await loadDatabase();
    updateLinkStatus();
};

function setupHeaderActions() {
    const fsBtn = document.getElementById('toggle-fullscreen');
    const helpBtn = document.getElementById('toggle-help');

    if (helpBtn) {
        helpBtn.onclick = () => {
            const modal = document.getElementById('help-modal');
            if (modal) modal.style.display = 'flex';
            else alert("Las instrucciones están disponibles en la pantalla de inicio del juego.");
        };
    }

    if (fsBtn) {
        fsBtn.onclick = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        };
    }
}

const HIGHSCORES_KEY = "casi_casi_scores";
let currentScoreMode = 'fixed-10';

function unlockAdminPanel() {
    loginSection.classList.add('hidden');
    adminPanel.classList.remove('hidden');
    renderQuestions();
    showAdminScores('fixed-10');
}

loginBtn.onclick = () => {
    const ok = window.MoroGamesAdmin
        ? MoroGamesAdmin.checkPass(adminPassInput.value)
        : adminPassInput.value.trim() === 'admin';
    if (ok) {
        if (window.MoroGamesAdmin) MoroGamesAdmin.unlock();
        unlockAdminPanel();
    } else {
        alert("Contraseña incorrecta");
    }
};

adminPassInput.onkeydown = (e) => {
    if (e.key === 'Enter') loginBtn.click();
};

if (window.MoroGamesAdmin && MoroGamesAdmin.isUnlocked()) {
    window.addEventListener('load', unlockAdminPanel);
}

function getHighScores() {
    if (typeof CasiCasiUtils !== 'undefined') return CasiCasiUtils.loadScores();
    const scores = localStorage.getItem(HIGHSCORES_KEY);
    return scores ? JSON.parse(scores) : { "fixed-10": [], "collector": [], "plusminus": [] };
}

async function persistScores(scores, { downloadFallback = true } = {}) {
    if (typeof CasiCasiUtils !== 'undefined') {
        return CasiCasiUtils.saveScores(scores, { syncFile: true, downloadFallback });
    }
    localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(scores));
    return 'cached';
}

window.showAdminScores = (mode) => {
    currentScoreMode = mode;
    document.querySelectorAll('.btn-tab').forEach(btn => {
        btn.classList.remove('active');
        if (btn.id === `tab-${mode === 'fixed-10' ? 'fixed' : mode}`) btn.classList.add('active');
    });

    const scores = getHighScores()[mode] || [];
    const list = document.getElementById('admin-scores-list');
    list.innerHTML = '';

    if (scores.length === 0) {
        list.innerHTML = '<p style="text-align: center; opacity: 0.6; padding: 1rem; font-size: 0.8rem;">No hay récords.</p>';
        return;
    }

    scores.forEach((s, i) => {
        const item = document.createElement('div');
        item.style.cssText = "display: flex; justify-content: space-between; font-size: 0.8rem; padding: 0.5rem; border-bottom: 1px solid var(--outline-variant); align-items: center;";
        
        let val = mode === 'collector' ? `${s.questions}p / ${s.time}s` : `${s.score} pts`;
        const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
        item.innerHTML = `
            <span><strong>#${i+1}</strong> ${esc(s.name)}</span>
            <span>${esc(val)} <small style="opacity:0.6; margin-left: 5px;">${esc(s.date ? s.date.split(' ')[0] : '')}</small></span>
        `;
        list.appendChild(item);
    });
};

document.getElementById('reset-scores-btn').onclick = async () => {
    if (confirm('¿Borrar todos los récords de la modalidad "' + currentScoreMode + '"?')) {
        const scores = getHighScores();
        scores[currentScoreMode] = [];
        await persistScores(scores, { downloadFallback: true });
        showAdminScores(currentScoreMode);
    }
};

async function loadDatabase() {
    if (typeof CasiCasiUtils !== 'undefined') {
        const loaded = await CasiCasiUtils.loadDB();
        if (loaded) {
            db = loaded;
            renderQuestions();
            return;
        }
    }
    const localData = localStorage.getItem(STORAGE_KEY);
    if (localData) {
        db = JSON.parse(localData);
        renderQuestions();
        return;
    }
    if (window.casiCasiDB) {
        db = window.casiCasiDB;
        await saveDB();
        renderQuestions();
    }
}

async function saveDB(options = {}) {
    let result = 'cached';
    if (typeof CasiCasiUtils !== 'undefined') {
        result = await CasiCasiUtils.saveDB(db, options);
    } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
    updateStats();
    return result;
}

function updateStats() {
    dbStats.textContent = `Total de preguntas: ${db.preguntas.length}`;
}

function renderQuestions() {
    const searchText = searchInput.value.toLowerCase();
    const filterCat = document.getElementById('filter-cat').value;
    const filterType = document.getElementById('filter-type').value;
    
    questionsList.innerHTML = '';
    const filtered = db.preguntas.filter(q => {
        const matchesText = q.texto.toLowerCase().includes(searchText);
        const matchesCat = filterCat === "" || q.categoria === filterCat;
        const matchesType = filterType === "" || q.tipo === filterType;
        return matchesText && matchesCat && matchesType;
    });

    filtered.forEach(q => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="col-id" style="opacity: 0.5; font-size: 0.7rem;">${q.id}</td>
            <td class="col-cat"><span class="category-tag active cat-${q.categoria.toLowerCase().replace(' ', '-')}">${q.categoria}</span></td>
            <td class="col-type"><span style="font-size: 0.75rem; font-weight: 700; opacity: 0.7;">${q.tipo}</span></td>
            <td class="col-text"><div class="admin-question-text">${q.texto}</div></td>
            <td class="col-ans"><span class="admin-ans-text">${q.respuesta}</span></td>
            <td class="col-actions">
                <div style="display: flex; gap: 4px; justify-content: center;">
                    <button class="btn-primary" onclick="editQuestion(${q.id})" style="padding: 6px; min-width: auto; box-shadow: 2px 2px 0 0 var(--ink);">✎</button>
                    <button class="btn-danger" onclick="deleteQuestion(${q.id})" style="padding: 6px; min-width: auto; box-shadow: 2px 2px 0 0 var(--ink);">✕</button>
                </div>
            </td>
        `;
        questionsList.appendChild(tr);
    });
    updateStats();
}

searchInput.oninput = () => renderQuestions();
document.getElementById('filter-cat').onchange = () => renderQuestions();
document.getElementById('filter-type').onchange = () => renderQuestions();

// CRUD operations
window.deleteQuestion = (id) => {
    if (confirm("¿Estás seguro de eliminar esta pregunta?")) {
        db.preguntas = db.preguntas.filter(q => q.id !== id);
        saveDB();
        renderQuestions();
    }
};

window.editQuestion = (id) => {
    const q = db.preguntas.find(curr => curr.id === id);
    if (!q) return;

    document.getElementById('edit-title').textContent = "Editar Pregunta";
    document.getElementById('edit-id').value = q.id;
    document.getElementById('edit-cat').value = q.categoria;
    document.getElementById('edit-type').value = q.tipo;
    document.getElementById('edit-text').value = q.texto;
    document.getElementById('edit-info').value = q.informacion || "";

    // Reset values
    document.getElementById('edit-ans-num').value = "";
    document.getElementById('edit-tolerance').value = "";
    document.getElementById('edit-ans-mm').value = "mayor";
    document.getElementById('edit-real').value = "";
    document.getElementById('edit-ans-text').value = "";

    if (q.tipo === "Aproximacion") {
        document.getElementById('edit-ans-num').value = q.respuesta;
        document.getElementById('edit-tolerance').value = q.tolerancia || 0;
    } else if (q.tipo === "Mas-Menos") {
        document.getElementById('edit-ans-mm').value = q.respuesta;
        document.getElementById('edit-real').value = q.real || "";
    } else {
        document.getElementById('edit-ans-text').value = q.respuesta;
    }

    updateFormFields();
    editModal.style.display = 'flex';
};

document.getElementById('add-q-btn').onclick = () => {
    document.getElementById('edit-title').textContent = "Nueva Pregunta";
    document.getElementById('edit-id').value = "";
    editForm.reset();
    updateFormFields();
    editModal.style.display = 'flex';
};

function updateFormFields() {
    const type = editType.value;
    document.getElementById('fields-aproximacion').classList.toggle('hidden', type !== "Aproximacion");
    document.getElementById('fields-masmenos').classList.toggle('hidden', type !== "Mas-Menos");
    document.getElementById('fields-text').classList.toggle('hidden', type === "Aproximacion" || type === "Mas-Menos");
}
window.updateFormFields = updateFormFields;

editForm.onsubmit = (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const type = editType.value;
    const text = document.getElementById('edit-text').value.trim();
    const cat = document.getElementById('edit-cat').value;
    const info = document.getElementById('edit-info').value.trim();

    // Validations
    if (!text) {
        alert("⚠️ Por favor, ingresa el texto de la pregunta");
        return;
    }

    if (type === "Aproximacion") {
        const ans = document.getElementById('edit-ans-num').value.trim();
        const tol = document.getElementById('edit-tolerance').value.trim();
        if (!ans) {
            alert("⚠️ Por favor, ingresa la respuesta numérica");
            return;
        }
        if (!tol) {
            alert("⚠️ Por favor, ingresa la tolerancia");
            return;
        }
    } else if (type === "Mas-Menos") {
        const real = document.getElementById('edit-real').value.trim();
        if (!real) {
            alert("⚠️ Por favor, ingresa el valor real para referencia");
            return;
        }
    } else if (type === "Indicios" || type === "Graficos") {
        const ans = document.getElementById('edit-ans-text').value.trim();
        if (!ans) {
            alert("⚠️ Por favor, ingresa la respuesta");
            return;
        }
    }

    let q = {
        id: id ? parseInt(id) : Date.now(),
        categoria: cat,
        tipo: type,
        texto: text,
        informacion: info
    };

    if (type === "Aproximacion") {
        q.respuesta = parseFloat(document.getElementById('edit-ans-num').value);
        q.tolerancia = parseFloat(document.getElementById('edit-tolerance').value) || 0;
    } else if (type === "Mas-Menos") {
        q.respuesta = document.getElementById('edit-ans-mm').value;
        q.real = document.getElementById('edit-real').value;
    } else {
        q.respuesta = document.getElementById('edit-ans-text').value;
    }

    const isNew = !id;
    if (id) {
        const index = db.preguntas.findIndex(curr => curr.id === parseInt(id));
        db.preguntas[index] = q;
    } else {
        db.preguntas.push(q);
    }

    saveDB();
    renderQuestions();
    
    if (isNew) {
        // Show success with option to add another
        if (confirm(`✅ ¡Pregunta agregada exitosamente!\n\n📌 ID: ${q.id}\n🏷️ ${q.categoria} - ${q.tipo}\n\n¿Deseas agregar otra pregunta?`)) {
            // Clear form for new question
            document.getElementById('edit-id').value = "";
            editForm.reset();
            updateFormFields();
            // Keep modal open
        } else {
            editModal.style.display = 'none';
        }
    } else {
        alert(`✅ ¡Pregunta actualizada exitosamente!`);
        editModal.style.display = 'none';
    }
};

// Import/Export
function parseCSVLine(text) {
    const result = [];
    let insideQuote = false;
    let entry = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"') {
            if (insideQuote && text[i + 1] === '"') {
                entry += '"';
                i++; // Skip next quote
            } else {
                insideQuote = !insideQuote;
            }
        } else if (char === ',' && !insideQuote) {
            result.push(entry);
            entry = '';
        } else {
            entry += char;
        }
    }
    result.push(entry);
    return result;
}

function convertToCSV(questions) {
    const header = ["categoria", "tipo", "texto", "respuesta", "tolerancia", "real", "informacion"];
    const rows = [header.join(",")];
    
    questions.forEach(q => {
        const row = [
            q.categoria || "",
            q.tipo || "",
            q.texto || "",
            q.respuesta !== undefined ? q.respuesta : "",
            q.tolerancia !== undefined ? q.tolerancia : "",
            q.real || "",
            q.informacion || ""
        ].map(val => {
            let stringVal = String(val).replace(/"/g, '""');
            if (stringVal.includes(',') || stringVal.includes('\n') || stringVal.includes('"')) {
                return `"${stringVal}"`;
            }
            return stringVal;
        });
        rows.push(row.join(","));
    });
    
    return rows.join("\n");
}

document.getElementById('export-btn').onclick = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "database.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
};

document.getElementById('export-csv-btn').onclick = () => {
    const csvContent = convertToCSV(db.preguntas);
    const dataStr = "data:text/csv;charset=utf-8,\uFEFF" + encodeURIComponent(csvContent);
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "preguntas.csv");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
};

document.getElementById('file-input').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.preguntas) {
                db = imported;
                saveDB();
                renderQuestions();
                alert("Base de datos importada con éxito");
            }
        } catch (err) {
            alert("Error al procesar el archivo JSON");
        }
    };
    reader.readAsText(file);
};

document.getElementById('reset-db-btn').onclick = async () => {
    if (confirm("¿Reset completo? Se borra el cache de esta PC y se recarga db.js del pendrive.")) {
        localStorage.removeItem(STORAGE_KEY);
        if (window.casiCasiDB) {
            db = JSON.parse(JSON.stringify(window.casiCasiDB));
            await saveDB({ syncFile: false });
        } else {
            await loadDatabase();
        }
        renderQuestions();
        alert("Base recargada desde db.js.");
    }
};

// Legacy CSV Import
document.getElementById('legacy-input').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const text = e.target.result;
        const rows = text.split('\n');
        
        let importedCount = 0;
        for (let i = 1; i < rows.length; i++) {
            if (!rows[i].trim()) continue;
            const cols = parseCSVLine(rows[i]);
            if (cols.length >= 4) {
                let q = {
                    id: Date.now() + i,
                    categoria: cols[0] ? cols[0].trim() : "",
                    tipo: cols[1] ? cols[1].trim() : "",
                    texto: cols[2] ? cols[2].trim() : "",
                    respuesta: cols[3] ? cols[3].trim() : "",
                    tolerancia: cols[4] ? parseFloat(cols[4].trim()) || 0 : 0,
                    real: cols[5] ? cols[5].trim() : "",
                    informacion: cols[6] ? cols[6].trim() : "Importado de CSV"
                };
                
                // Parse numeric response if type is Aproximacion
                if (q.tipo === "Aproximacion") {
                    q.respuesta = parseFloat(q.respuesta) || 0;
                }
                
                db.preguntas.push(q);
                importedCount++;
            }
        }
        saveDB();
        renderQuestions();
        alert(`Se han importado ${importedCount} preguntas de la base de datos.`);
    };
    reader.readAsText(file);
};

// Export/Import Scores
document.getElementById('export-scores-btn').onclick = async () => {
    const scores = getHighScores();
    if (typeof CasiCasiUtils !== 'undefined') {
        await CasiCasiUtils.syncRecordsToPendrive(scores, { downloadFallback: true });
        CasiCasiUtils.exportScoresJSON(scores);
        alert('Récords exportados (records.js + records.json).');
    }
};

let pendingImportedScores = null;

document.getElementById('scores-file-input').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported && (imported['fixed-10'] || imported['collector'] || imported['plusminus'])) {
                pendingImportedScores = imported;
                document.getElementById('import-scores-modal').style.display = 'flex';
            } else {
                alert("Error: El archivo JSON no tiene un formato válido de récords.");
            }
        } catch (err) {
            alert("Error al procesar el archivo JSON de récords.");
        }
        document.getElementById('scores-file-input').value = "";
    };
    reader.readAsText(file);
};

document.getElementById('btn-cancel-import').onclick = () => {
    document.getElementById('import-scores-modal').style.display = 'none';
    pendingImportedScores = null;
};

document.getElementById('btn-replace-scores').onclick = async () => {
    if (pendingImportedScores) {
        const newScores = {
            "fixed-10": pendingImportedScores["fixed-10"] || [],
            "collector": pendingImportedScores["collector"] || [],
            "plusminus": pendingImportedScores["plusminus"] || []
        };
        await persistScores(newScores, { downloadFallback: true });
        showAdminScores(currentScoreMode);
        alert("Récords reemplazados y sincronizados.");
    }
    document.getElementById('import-scores-modal').style.display = 'none';
    pendingImportedScores = null;
};

document.getElementById('btn-merge-scores').onclick = async () => {
    if (pendingImportedScores) {
        let currentScores = getHighScores();
        if (typeof CasiCasiUtils !== 'undefined') {
            currentScores = CasiCasiUtils.mergeScores(currentScores, pendingImportedScores);
        } else {
            const modes = ["fixed-10", "collector", "plusminus"];
            modes.forEach(mode => {
                let combined = [...(currentScores[mode] || []), ...(pendingImportedScores[mode] || [])];
                if (mode === 'collector') {
                    combined.sort((a, b) => {
                        if (a.questions !== b.questions) return a.questions - b.questions;
                        return a.time - b.time;
                    });
                } else {
                    combined.sort((a, b) => b.score - a.score);
                }
                currentScores[mode] = combined.slice(0, 5);
            });
        }
        await persistScores(currentScores, { downloadFallback: true });
        showAdminScores(currentScoreMode);
        alert("Récords fusionados y sincronizados.");
    }
    document.getElementById('import-scores-modal').style.display = 'none';
    pendingImportedScores = null;
};



async function updateLinkStatus() {
    const el = document.getElementById('cc-link-status');
    if (!el) return;
    const linked = typeof isRootLinked === 'function' ? await isRootLinked() : false;
    el.textContent = linked
        ? 'Estado: carpeta vinculada — auto-guarda db.js y records.js'
        : 'Estado: sin vincular — usá “Vincular carpeta” o sincronizá/descargá db.js / records.js';
    el.style.color = linked ? 'var(--cat-naturaleza, #22c55e)' : 'var(--on-surface-variant)';
}

function setupPortableBackupUI() {
    const linkBtn = document.getElementById('btn-link-folder');
    const syncBtn = document.getElementById('btn-sync-usb');
    const syncBtnPortable = document.getElementById('btn-sync-usb-portable');
    const unlinkBtn = document.getElementById('btn-unlink-folder');
    const reloadScoresBtn = document.getElementById('btn-reload-records-js');

    if (typeof MoroGamesMode !== 'undefined' && MoroGamesMode.applyModeToDom) {
        MoroGamesMode.applyModeToDom();
    }

    async function runSyncExport() {
        const dbResult = await saveDB({ syncFile: true, downloadFallback: true });
        const scores = getHighScores();
        const recResult = await persistScores(scores, { downloadFallback: true });
        await updateLinkStatus();
        const isWeb = window.MOROGAMES_IS_WEB;
        if (!isWeb && (dbResult === 'written' || recResult === 'written')) {
            alert('db.js y records.js sincronizados al pendrive.');
        } else {
            alert(isWeb
                ? 'Se descargaron db.js / records.js. Subilos al servidor reemplazando los archivos del juego.'
                : 'Sin carpeta vinculada: se descargaron db.js / records.js. Reemplazalos en la carpeta del juego.');
        }
    }

    if (linkBtn) {
        linkBtn.onclick = async () => {
            try {
                await selectRootDirectory();
                await updateLinkStatus();
                alert('Carpeta vinculada. Elegí la carpeta que contiene index.html, db.js y records.js.');
            } catch (e) {
                if (e.name !== 'AbortError') alert('No se pudo vincular: ' + e.message);
            }
        };
    }

    if (unlinkBtn) {
        unlinkBtn.onclick = async () => {
            if (typeof removeRootDirectory === 'function') await removeRootDirectory();
            await updateLinkStatus();
        };
    }

    if (syncBtn) syncBtn.onclick = runSyncExport;
    if (syncBtnPortable) syncBtnPortable.onclick = runSyncExport;

    if (reloadScoresBtn) {
        reloadScoresBtn.onclick = () => {
            if (window.casiCasiRecords && typeof CasiCasiUtils !== 'undefined') {
                const merged = CasiCasiUtils.mergeScores(window.casiCasiRecords, CasiCasiUtils.emptyScores());
                CasiCasiUtils.saveScoresLocal(merged);
                showAdminScores(currentScoreMode);
                alert('Récords recargados desde records.js.');
            } else {
                alert('No hay records.js cargado.');
            }
        };
    }
}

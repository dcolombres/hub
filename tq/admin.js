/**
 * Tutti Quanti - Admin Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
    let db = null;
    let editState = { type: null, id: null };

    // --- INITIALIZATION ---
    async function init() {
        db = await Utils.loadDB();
        if (!db) return;

        Utils.loadRanking();
        Utils.applyStyles(db.configuracion);
        renderConfig();
        renderCategories();
        renderWords();
        renderStats();
        renderRankingAdmin();
        setupEventListeners();
        updateFsLinkStatus();
        if (typeof MoroGamesMode !== 'undefined' && MoroGamesMode.applyModeToDom) {
            MoroGamesMode.applyModeToDom();
        }
    }

    async function updateFsLinkStatus() {
        const el = document.getElementById('fs-link-status');
        if (!el) return;
        try {
            const linked = typeof isRootLinked === 'function' && await isRootLinked();
            el.textContent = linked
                ? 'Estado: carpeta vinculada — los cambios se pueden escribir al pendrive'
                : 'Estado: sin vincular — usá “Vincular carpeta” o descargá db.js / records.js';
            el.style.color = linked ? '#10b981' : '#666';
        } catch (e) {
            el.textContent = 'Estado: no disponible en este navegador';
        }
    }

    function setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.admin-nav button').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.admin-nav button').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
                if (btn.dataset.tab === 'backup') updateFsLinkStatus();
            };
        });

        // Config Save
        document.getElementById('btn-save-config').onclick = saveConfig;

        // Backup Actions
        document.getElementById('btn-export-db').onclick = () => Utils.exportJSON(db);
        const btnExportDbjs = document.getElementById('btn-export-dbjs');
        if (btnExportDbjs) {
            btnExportDbjs.onclick = () => {
                Utils.exportDBJS(db);
                alert('Se descargó db.js. Reemplazá el archivo en la carpeta del pendrive.');
            };
        }
        const btnLink = document.getElementById('btn-link-folder');
        if (btnLink) {
            btnLink.onclick = async () => {
                try {
                    await selectRootDirectory();
                    await updateFsLinkStatus();
                    alert('Carpeta vinculada. Elegí la carpeta que contiene index.html, db.js y records.js.');
                } catch (e) {
                    if (e && e.name !== 'AbortError') {
                        alert('No se pudo vincular: ' + (e.message || e));
                    }
                }
            };
        }
        const btnSync = document.getElementById('btn-sync-pendrive');
        if (btnSync) {
            btnSync.onclick = async () => {
                const ranking = Utils.loadRanking();
                const dbOk = await Utils.syncDBToPendrive(db);
                const recResult = await Utils.syncRecordsToPendrive(ranking, { downloadFallback: false });
                if (dbOk && recResult === 'written') {
                    alert('✅ db.js y records.js sincronizados al pendrive.');
                } else if (!dbOk && recResult !== 'written') {
                    Utils.exportDBJS(db);
                    await Utils.syncRecordsToPendrive(ranking, { downloadFallback: true });
                    alert('No hay carpeta vinculada. Se descargaron db.js y records.js: movelos a la carpeta del juego en el USB.');
                } else {
                    alert(`Sincronización parcial. DB: ${dbOk ? 'OK' : 'falló'}. Records: ${recResult}.`);
                }
                showIndicator();
                updateFsLinkStatus();
            };
        }

        document.getElementById('btn-import-trigger').onclick = () => document.getElementById('import-file').click();
        document.getElementById('import-file').onchange = async (e) => {
            if (e.target.files.length > 0) {
                try {
                    const file = e.target.files[0];
                    let newData;
                    if (file.name.endsWith('.js')) {
                        const text = await file.text();
                        const start = text.indexOf('{');
                        const end = text.lastIndexOf('}');
                        if (start === -1 || end === -1) throw new Error('Formato db.js inválido');
                        newData = JSON.parse(text.substring(start, end + 1));
                    } else {
                        newData = await Utils.importJSON(file);
                    }
                    db = newData;
                    await Utils.saveDB(db);
                    location.reload();
                } catch (err) {
                    alert("Error al importar el archivo: " + err.message);
                }
            }
        };
        document.getElementById('btn-reset-db').onclick = () => {
            if (confirm("¿Estás seguro? Se perderán todos los cambios locales de este navegador y se recargará db.js del pendrive.")) {
                localStorage.removeItem(Utils.STORAGE_DB);
                location.reload();
            }
        };

        // Filters
        document.getElementById('filter-mode').onchange = () => {
            document.getElementById('filter-level').value = "";
            document.getElementById('filter-subcat').value = "";
            renderWords();
        };
        document.getElementById('filter-level').onchange = () => {
            document.getElementById('filter-subcat').value = "";
            renderWords();
        };
        document.getElementById('filter-subcat').onchange = renderWords;
        document.getElementById('filter-letter').onchange = renderWords;
        document.getElementById('search-word').oninput = renderWords;

        // Modals
        document.querySelectorAll('.close-modal').forEach(span => {
            span.onclick = () => document.getElementById('edit-modal').classList.remove('active');
        });

        document.getElementById('btn-save-edit').onclick = saveEdit;
        document.getElementById('btn-add-word').onclick = () => showEditModal('word');
        document.getElementById('btn-mass-load').onclick = () => showEditModal('mass-load');
        document.getElementById('btn-add-category').onclick = () => showEditModal('category');
        document.getElementById('btn-add-level').onclick = () => showEditModal('level');
        document.getElementById('btn-add-subcategory').onclick = () => showEditModal('subcategory');

        // Sub-tabs in Categories
        document.querySelectorAll('.sub-nav button').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.sub-nav button').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.sub-tab-content').forEach(t => t.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`subtab-${btn.dataset.subtab}`).classList.add('active');
            };
        });

        document.getElementById('filter-subcat-mode').onchange = renderSubcategoriesInTab;
        document.getElementById('filter-subcat-level').onchange = renderSubcategoriesInTab;
        // Ranking Actions
        document.getElementById('btn-clear-ranking').onclick = async () => {
            if (confirm("¿Estás seguro de borrar todo el ranking de 10x100?")) {
                Utils.saveRanking([]);
                window.tqRecords = { records: [] };
                await Utils.syncRecordsToPendrive([], { downloadFallback: false });
                renderRankingAdmin();
                showIndicator();
            }
        };

        document.getElementById('btn-export-ranking').onclick = exportRankingJSON;

        document.getElementById('btn-import-from-json').onclick = () => {
            try {
                if (window.tqRecords && window.tqRecords.records) {
                    const merged = Utils.mergeRankings(window.tqRecords.records, []);
                    Utils.saveRanking(merged);
                    renderRankingAdmin();
                    showIndicator();
                    alert(`✅ Se cargaron ${merged.length} records desde records.js al cache local.`);
                } else {
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = '.js,.json';
                    fileInput.onchange = (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (evt) => {
                            try {
                                const text = evt.target.result;
                                const jsonStart = text.indexOf('{');
                                const jsonEnd = text.lastIndexOf('}');
                                if (jsonStart === -1 || jsonEnd === -1) throw new Error('Formato no válido.');
                                const parsed = JSON.parse(text.substring(jsonStart, jsonEnd + 1));
                                const list = Utils.mergeRankings(parsed.records || [], []);
                                Utils.saveRanking(list);
                                renderRankingAdmin();
                                showIndicator();
                                alert(`✅ Se cargaron ${list.length} records del archivo ${file.name}.`);
                            } catch (err) {
                                alert('Error al procesar el archivo: ' + err.message);
                            }
                        };
                        reader.readAsText(file);
                    };
                    fileInput.click();
                }
            } catch (e) {
                alert('Error al cargar records: ' + e.message);
            }
        };
    }

    // --- RANKING TAB ---
    function renderRankingAdmin() {
        const body = document.getElementById('ranking-admin-body');
        body.innerHTML = '';
        try {
            const ranking = Utils.loadRanking();
            if (ranking.length === 0) {
                body.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">No hay records registrados.</td></tr>';
                return;
            }

            ranking.forEach((r, i) => {
                const tr = document.createElement('tr');
                const esc = (window.MoroGamesText && MoroGamesText.escapeHtml) ? MoroGamesText.escapeHtml : (v) => String(v ?? '');
                tr.innerHTML = `
                    <td>${i + 1}</td>
                    <td><strong>${esc(r.name)}</strong></td>
                    <td style="color: var(--magenta); font-weight: bold;">${esc(r.score)}</td>
                    <td><small>${esc(r.date)}</small></td>
                    <td>
                        <button class="btn-sm btn-magenta" onclick="window.deleteRankingEntry(${i})"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                body.appendChild(tr);
            });
        } catch (e) {
            body.innerHTML = '<tr><td colspan="5">Error leyendo records.</td></tr>';
        }
    }

    window.deleteRankingEntry = async (index) => {
        if (confirm("¿Borrar este record?")) {
            try {
                let ranking = Utils.loadRanking();
                ranking.splice(index, 1);
                Utils.saveRanking(ranking);
                renderRankingAdmin();
                showIndicator();
                await Utils.syncRecordsToPendrive(ranking, { downloadFallback: false });
            } catch (e) {}
        }
    };

    async function exportRankingJSON() {
        try {
            const ranking = Utils.loadRanking();
            const result = await Utils.syncRecordsToPendrive(ranking, { downloadFallback: true });
            if (result === 'written') {
                alert("✅ records.js guardado automáticamente en la carpeta del pendrive.");
            } else {
                alert("Se descargó records.js. Reemplazá el archivo en la carpeta del juego.");
            }
        } catch (e) {
            alert("Error al exportar el ranking.");
        }
    }

    // --- CONFIG TAB ---
    function renderConfig() {
        const c = db.configuracion;
        document.getElementById('cfg-tiempo').value = c.tiempo_por_ronda;
        document.getElementById('cfg-letras').value = c.letras_anuladas.join(', ');
        document.getElementById('cfg-pts-ok').value = c.puntos_correcta;
        document.getElementById('cfg-pts-err').value = c.puntos_incorrecta;
        document.getElementById('cfg-col-prim').value = c.colores_primario;
        document.getElementById('cfg-col-sec').value = c.colores_secundario;
        document.getElementById('cfg-col-mag').value = c.colores_magenta;
        document.getElementById('cfg-col-bg').value = c.colores_fondo;
    }

    async function saveConfig() {
        const c = db.configuracion;
        c.tiempo_por_ronda = parseInt(document.getElementById('cfg-tiempo').value);
        c.letras_anuladas = document.getElementById('cfg-letras').value.split(',').map(l => l.trim().toUpperCase()).filter(l => l);
        c.puntos_correcta = parseInt(document.getElementById('cfg-pts-ok').value);
        c.puntos_incorrecta = parseInt(document.getElementById('cfg-pts-err').value);
        c.colores_primario = document.getElementById('cfg-col-prim').value;
        c.colores_secundario = document.getElementById('cfg-col-sec').value;
        c.colores_magenta = document.getElementById('cfg-col-mag').value;
        c.colores_fondo = document.getElementById('cfg-col-bg').value;

        await Utils.saveDB(db);
        Utils.applyStyles(c);
        showIndicator();
    }

    function renderCategories() {
        const body = document.getElementById('category-table-body');
        body.innerHTML = '';
        db.categorias.forEach(cat => {
            const subcats = db.subcategorias.filter(s => s.categoria_id === cat.id);
            const wordCount = db.palabras.filter(p => subcats.some(s => s.id === p.subcategoria_id)).length;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${cat.nombre} <strong>(${wordCount})</strong></td>
                <td><span class="badge ${cat.activa ? 'badge-mode' : 'badge-level'}" style="background: ${cat.activa ? '' : '#999'}">${cat.activa ? 'Activa' : 'Inactiva'}</span></td>
                <td>
                    <button class="btn-sm btn-primary" onclick="window.editCategory(${cat.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-sm btn-magenta" onclick="window.deleteCategory(${cat.id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            body.appendChild(tr);
        });
        renderLevelsAdmin();
        renderSubcategoriesInTab();
    }

    function renderLevelsAdmin() {
        const body = document.getElementById('level-table-body');
        body.innerHTML = '';
        db.niveles.forEach(lvl => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${lvl.nombre}</td>
                <td>
                    <button class="btn-sm btn-primary" onclick="window.editLevel(${lvl.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-sm btn-magenta" onclick="window.deleteLevel(${lvl.id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            body.appendChild(tr);
        });
    }

    function renderSubcategoriesInTab() {
        const modeFilter = document.getElementById('filter-subcat-mode');
        const levelFilter = document.getElementById('filter-subcat-level');

        // Guardar valores actuales
        const currentMode = modeFilter.value;
        const currentLevel = levelFilter.value;

        // 1. Repoblar filtro de Modos
        modeFilter.innerHTML = '<option value="">Todos los Modos</option>';
        db.categorias.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.nombre;
            if (c.id == currentMode) opt.selected = true;
            modeFilter.appendChild(opt);
        });

        // 2. Repoblar filtro de Niveles basado en el Modo seleccionado (EXCLUSIVIDAD)
        levelFilter.innerHTML = '<option value="">Todos los Niveles</option>';
        let availableLevels = [];
        if (currentMode) {
            // Solo niveles que tienen subcategorías en este modo
            const subcatsInMode = db.subcategorias.filter(s => s.categoria_id == currentMode);
            const levelIds = [...new Set(subcatsInMode.map(s => s.nivel_id))];
            availableLevels = db.niveles.filter(n => levelIds.includes(n.id));
        } else {
            availableLevels = db.niveles;
        }

        availableLevels.forEach(n => {
            const opt = document.createElement('option');
            opt.value = n.id;
            opt.textContent = n.nombre;
            if (n.id == currentLevel) opt.selected = true;
            levelFilter.appendChild(opt);
        });

        const filtered = db.subcategorias.filter(s => {
            const matchMode = !modeFilter.value || s.categoria_id == modeFilter.value;
            const matchLevel = !levelFilter.value || s.nivel_id == levelFilter.value;
            return matchMode && matchLevel;
        });

        const body = document.getElementById('subcategory-table-body');
        body.innerHTML = '';
        filtered.forEach(s => {
            const mode = db.categorias.find(c => c.id === s.categoria_id);
            const lvl = db.niveles.find(n => n.id === s.nivel_id);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.nombre}</td>
                <td><small>${mode ? mode.nombre : '?'} &gt; ${lvl ? lvl.nombre : '?'}</small></td>
                <td>
                    <button class="btn-sm btn-primary" onclick="window.editSubcategory(${s.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-sm btn-magenta" onclick="window.deleteSubcategory(${s.id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            body.appendChild(tr);
        });
    }

    // Listener para actualizar niveles cuando cambia el modo en el filtro
    document.addEventListener('change', (e) => {
        if (e.target.id === 'filter-subcat-mode') {
            document.getElementById('filter-subcat-level').value = ""; // Reset nivel al cambiar modo
            renderSubcategoriesInTab();
        }
    });

    window.editLevel = (id) => showEditModal('level', id);
    window.deleteLevel = async (id) => {
        if (confirm("¿Borrar este nivel? Esto afectará a las subcategorías vinculadas.")) {
            db.niveles = db.niveles.filter(n => n.id !== id);
            await Utils.saveDB(db);
            renderLevelsAdmin();
            renderSubcategoriesInTab(); // Actualizar filtros de subs
        }
    };

    window.editSubcategory = (id) => showEditModal('subcategory', id);
    window.deleteSubcategory = async (id) => {
        if (confirm("¿Borrar esta subcategoría? Se perderán sus palabras.")) {
            db.subcategorias = db.subcategorias.filter(s => s.id !== id);
            db.palabras = db.palabras.filter(p => p.subcategoria_id !== id);
            await Utils.saveDB(db);
            renderSubcategoriesInTab();
        }
    };

    window.editCategory = (id) => showEditModal('category', id);
    window.deleteCategory = async (id) => {
        if (confirm("¿Borrar esta categoría?")) {
            db.categorias = db.categorias.filter(c => c.id !== id);
            await Utils.saveDB(db);
            renderCategories();
            renderSubcategoriesInTab(); // Actualizar filtros de subs
        }
    };

    // --- WORDS TAB ---
    function renderWords() {
        const modeFilter = document.getElementById('filter-mode');
        const levelFilter = document.getElementById('filter-level');
        const subcatFilter = document.getElementById('filter-subcat');
        const letterFilter = document.getElementById('filter-letter');
        const searchInput = document.getElementById('search-word');

        // 1. Populate Mode Filter
        const currentModeVal = modeFilter.value;
        modeFilter.innerHTML = '<option value="">Todos los Modos</option>';
        db.categorias.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.nombre;
            if (c.id == currentModeVal) opt.selected = true;
            modeFilter.appendChild(opt);
        });

        // 2. Populate Level Filter based on Mode
        const selectedMode = modeFilter.value;
        const currentLevel = levelFilter.value;
        levelFilter.innerHTML = '<option value="">Todos los Niveles</option>';
        
        let levelIds = [];
        if (selectedMode) {
            const subcatsInMode = db.subcategorias.filter(s => s.categoria_id == selectedMode);
            levelIds = [...new Set(subcatsInMode.map(s => s.nivel_id))];
        } else {
            levelIds = [...new Set(db.subcategorias.map(s => s.nivel_id))];
        }
        
        db.niveles.filter(n => levelIds.includes(n.id)).forEach(n => {
            const opt = document.createElement('option');
            opt.value = n.id;
            opt.textContent = n.nombre;
            if (n.id == currentLevel) opt.selected = true;
            levelFilter.appendChild(opt);
        });

        // 3. Populate Subcat Filter based on Level/Mode
        const selectedLevel = levelFilter.value;
        const currentSubcat = subcatFilter.value;
        subcatFilter.innerHTML = '<option value="">Todas las Subcategorías</option>';
        
        const filteredSubcats = db.subcategorias.filter(s => {
            const matchMode = !selectedMode || s.categoria_id == selectedMode;
            const matchLevel = !selectedLevel || s.nivel_id == selectedLevel;
            return matchMode && matchLevel;
        });

        filteredSubcats.forEach(s => {
            const count = db.palabras.filter(p => p.subcategoria_id === s.id).length;
            const lvl = db.niveles.find(n => n.id === s.nivel_id);
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `[${lvl ? lvl.nombre : '?'}] ${s.nombre} (${count})`;
            if (s.id == currentSubcat) opt.selected = true;
            subcatFilter.appendChild(opt);
        });
        
        // 4. Populate letters if empty
        if (letterFilter.options.length <= 1) {
            letterFilter.innerHTML = '<option value="">Todas las Letras</option>';
            const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
            letters.forEach(l => {
                const opt = document.createElement('option');
                opt.value = l;
                opt.textContent = l;
                letterFilter.appendChild(opt);
            });
        }

        const filtered = db.palabras.filter(p => {
            const sub = db.subcategorias.find(s => s.id === p.subcategoria_id);
            const matchMode = !selectedMode || (sub && sub.categoria_id == selectedMode);
            const matchLevel = !selectedLevel || (sub && sub.nivel_id == selectedLevel);
            const matchSub = !subcatFilter.value || p.subcategoria_id == subcatFilter.value;
            const matchLetter = !letterFilter.value || p.letra == letterFilter.value;
            const matchSearch = !searchInput.value || Utils.normalize(p.palabra).includes(Utils.normalize(searchInput.value));
            return matchMode && matchLevel && matchSub && matchLetter && matchSearch;
        });

        const body = document.getElementById('word-table-body');
        body.innerHTML = '';
        filtered.slice(0, 100).forEach(p => {
            const sub = db.subcategorias.find(s => s.id === p.subcategoria_id);
            const mode = sub ? db.categorias.find(c => c.id === sub.categoria_id) : null;
            const lvl = sub ? db.niveles.find(n => n.id === sub.nivel_id) : null;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.palabra}</td>
                <td>${p.letra}</td>
                <td>
                    <small style="color: #888;">${mode ? mode.nombre : '?'} &gt; ${lvl ? lvl.nombre : '?'}</small><br>
                    <strong>${sub ? sub.nombre : 'N/A'}</strong>
                </td>
                <td>
                    <button class="btn-sm btn-primary" onclick="window.editWord(${p.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-sm btn-magenta" onclick="window.deleteWord(${p.id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            body.appendChild(tr);
        });
    }

    window.editWord = (id) => showEditModal('word', id);
    window.deleteWord = async (id) => {
        if (confirm("¿Borrar esta palabra?")) {
            db.palabras = db.palabras.filter(p => p.id !== id);
            await Utils.saveDB(db);
            renderWords();
        }
    };

    // --- MODALS ---
    function showEditModal(type, id = null) {
        editState = { type, id };
        const title = document.getElementById('edit-modal-title');
        const body = document.getElementById('edit-modal-body');
        body.innerHTML = '';

        if (type === 'category') {
            const cat = id ? db.categorias.find(c => c.id === id) : { nombre: '', activa: true };
            title.textContent = id ? 'Editar Categoría' : 'Nueva Categoría';
            body.innerHTML = `
                <div class="form-group">
                    <label>Nombre</label>
                    <input type="text" id="edit-cat-name" value="${cat.nombre}">
                </div>
                <div class="form-group">
                    <label>Activa</label>
                    <select id="edit-cat-active">
                        <option value="true" ${cat.activa ? 'selected' : ''}>Sí</option>
                        <option value="false" ${!cat.activa ? 'selected' : ''}>No</option>
                    </select>
                </div>
            `;
        } else if (type === 'subcategory') {
            const currentModeFilter = document.getElementById('filter-subcat-mode').value;
            const currentLevelFilter = document.getElementById('filter-subcat-level').value;

            const sub = id ? db.subcategorias.find(s => s.id === id) : { 
                nombre: '', 
                categoria_id: currentModeFilter ? parseInt(currentModeFilter) : (db.categorias[0] ? db.categorias[0].id : 0), 
                nivel_id: currentLevelFilter ? parseInt(currentLevelFilter) : (db.niveles[0] ? db.niveles[0].id : 0),
                letras_anuladas: []
            };
            title.textContent = id ? 'Editar Subcategoría' : 'Nueva Subcategoría';
            
            const updateLevelOpts = (modeId, selectedLevelId) => {
                const subcatsInMode = db.subcategorias.filter(s => s.categoria_id == modeId);
                const levelIds = [...new Set(subcatsInMode.map(s => s.nivel_id))];
                const availableLevels = db.niveles.filter(n => levelIds.includes(n.id));
                
                let opts = '';
                availableLevels.forEach(n => {
                    opts += `<option value="${n.id}" ${n.id == selectedLevelId ? 'selected' : ''}>${n.nombre}</option>`;
                });
                return opts;
            };

            let modeOpts = '';
            db.categorias.forEach(c => modeOpts += `<option value="${c.id}" ${c.id == sub.categoria_id ? 'selected' : ''}>${c.nombre}</option>`);

            body.innerHTML = `
                <div class="form-group">
                    <label>Nombre de la Subcategoría</label>
                    <input type="text" id="edit-sub-name" value="${sub.nombre}" placeholder="Ej: Próceres, Marcas de autos...">
                </div>
                <div class="form-group">
                    <label>Modo de Juego (Dependencia)</label>
                    <select id="edit-sub-mode">${modeOpts}</select>
                </div>
                <div class="form-group">
                    <label>Nivel (Dificultad/Grupo)</label>
                    <select id="edit-sub-level">${updateLevelOpts(sub.categoria_id, sub.nivel_id)}</select>
                </div>
                <div class="form-group">
                    <label>Letras Anuladas (Específicas para esta subcategoría)</label>
                    <input type="text" id="edit-sub-disabled" value="${(sub.letras_anuladas || []).join(', ')}" placeholder="Ej: A, B, C (Separadas por coma)">
                    <small>Se sumarán a las anuladas por defecto (Ñ, W, X).</small>
                </div>
            `;

            // Listener para actualizar niveles en el modal cuando cambia el modo
            document.getElementById('edit-sub-mode').onchange = (e) => {
                const newModeId = e.target.value;
                document.getElementById('edit-sub-level').innerHTML = updateLevelOpts(newModeId, null);
            };
        } else if (type === 'level') {
            const lvl = id ? db.niveles.find(n => n.id === id) : { nombre: '' };
            title.textContent = id ? 'Editar Nivel' : 'Nuevo Nivel';
            body.innerHTML = `
                <div class="form-group">
                    <label>Nombre del Nivel</label>
                    <input type="text" id="edit-lvl-name" value="${lvl.nombre}">
                </div>
            `;
        } else if (type === 'word') {
            const word = id ? db.palabras.find(p => p.id === id) : { palabra: '', letra: 'A', subcategoria_id: db.subcategorias[0].id };
            title.textContent = id ? 'Editar Palabra' : 'Nueva Palabra';
            
            let subcatOpts = '';
            db.subcategorias.forEach(s => {
                const mode = db.categorias.find(c => c.id === s.categoria_id);
                const lvl = db.niveles.find(n => n.id === s.nivel_id);
                const path = `${mode ? mode.nombre : '?'} > ${lvl ? lvl.nombre : '?'}`;
                subcatOpts += `<option value="${s.id}" ${s.id === word.subcategoria_id ? 'selected' : ''}>[${path}] ${s.nombre}</option>`;
            });

            body.innerHTML = `
                <div class="form-group">
                    <label>Palabra</label>
                    <input type="text" id="edit-word-val" value="${word.palabra}">
                </div>
                <div class="form-group">
                    <label>Letra</label>
                    <input type="text" id="edit-word-letter" value="${word.letra}" maxlength="1">
                </div>
                <div class="form-group">
                    <label>Subcategoría (Modo > Nivel > Sub)</label>
                    <select id="edit-word-subcat">${subcatOpts}</select>
                </div>
            `;
        } else if (type === 'mass-load') {
            title.textContent = 'Carga Masiva de Palabras';
            let subcatOpts = '';
            db.subcategorias.forEach(s => {
                const mode = db.categorias.find(c => c.id === s.categoria_id);
                const lvl = db.niveles.find(n => n.id === s.nivel_id);
                const path = `${mode ? mode.nombre : '?'} > ${lvl ? lvl.nombre : '?'}`;
                subcatOpts += `<option value="${s.id}">[${path}] ${s.nombre}</option>`;
            });

            body.innerHTML = `
                <div class="form-group">
                    <label>Subcategoría de destino</label>
                    <select id="edit-mass-subcat">${subcatOpts}</select>
                </div>
                <div class="form-group">
                    <label>Palabras (separadas por coma)</label>
                    <textarea id="edit-mass-words" rows="10" placeholder="Ejemplo: Cruise, Pitt, Gibson, Pacino, Streep..."></textarea>
                    <small>Solo <strong>una palabra</strong> por ítem (sin espacios ni guiones). Personas → apellido o seudónimo. Bandas → Queen, no Rolling Stones.</small>
                </div>
            `;
        }

        document.getElementById('edit-modal').classList.add('active');
    }

    async function saveEdit() {
        if (editState.type === 'category') {
            const name = document.getElementById('edit-cat-name').value;
            const active = document.getElementById('edit-cat-active').value === 'true';
            
            if (editState.id) {
                const cat = db.categorias.find(c => c.id === editState.id);
                cat.nombre = name;
                cat.activa = active;
            } else {
                db.categorias.push({ id: Date.now(), nombre: name, activa: active });
            }
            renderCategories();
        } else if (editState.type === 'level') {
            const name = document.getElementById('edit-lvl-name').value;
            if (editState.id) {
                const lvl = db.niveles.find(n => n.id === editState.id);
                lvl.nombre = name;
            } else {
                db.niveles.push({ id: Date.now(), nombre: name });
            }
            renderLevelsAdmin();
        } else if (editState.type === 'subcategory') {
            const name = document.getElementById('edit-sub-name').value.trim();
            const modeId = parseInt(document.getElementById('edit-sub-mode').value);
            const levelId = parseInt(document.getElementById('edit-sub-level').value);
            const disabledStr = document.getElementById('edit-sub-disabled').value;
            const disabledArr = disabledStr.split(',').map(s => s.trim().toUpperCase()).filter(s => s.length === 1);

            if (!name) { alert("El nombre es obligatorio"); return; }
            if (!modeId || !levelId) { alert("Debe seleccionar Modo y Nivel"); return; }

            if (editState.id) {
                const sub = db.subcategorias.find(s => s.id === editState.id);
                sub.nombre = name;
                sub.categoria_id = modeId;
                sub.nivel_id = levelId;
                sub.letras_anuladas = disabledArr;
            } else {
                db.subcategorias.push({ id: Date.now(), nombre: name, categoria_id: modeId, nivel_id: levelId, permite_api: false, letras_anuladas: disabledArr });
            }
            renderSubcategoriesInTab();
        } else if (editState.type === 'word') {
            const val = document.getElementById('edit-word-val').value.trim();
            if (!Utils.isSingleWord(val)) {
                alert('Solo se permiten palabras simples (sin espacios ni guiones).\nEj: Cruise, Queen, Matrix — no "Tom Cruise" ni "Rolling Stones".');
                return;
            }
            const letter = Utils.letterOf(val) || document.getElementById('edit-word-letter').value.toUpperCase();
            const subcat = parseInt(document.getElementById('edit-word-subcat').value);

            if (editState.id) {
                const word = db.palabras.find(p => p.id === editState.id);
                word.palabra = val;
                word.letra = letter;
                word.subcategoria_id = subcat;
            } else {
                db.palabras.push({ id: Date.now(), palabra: val, letra: letter, subcategoria_id: subcat, activa: true });
            }
            renderWords();
        } else if (editState.type === 'mass-load') {
            const subcatId = parseInt(document.getElementById('edit-mass-subcat').value);
            const wordsRaw = document.getElementById('edit-mass-words').value;
            const originalList = wordsRaw.split(',').map(w => w.trim()).filter(w => w.length > 0);
            const wordsList = originalList.filter(w => Utils.isSingleWord(w));
            const rejectedCount = originalList.length - wordsList.length;

            let addedCount = 0;
            let dupCount = 0;

            wordsList.forEach(w => {
                const firstLetter = Utils.letterOf(w);
                const exists = db.palabras.some(p => p.subcategoria_id === subcatId && Utils.normalize(p.palabra) === Utils.normalize(w));

                if (exists) {
                    dupCount++;
                } else if (firstLetter) {
                    db.palabras.push({
                        id: Date.now() + addedCount,
                        palabra: w,
                        letra: firstLetter,
                        subcategoria_id: subcatId,
                        activa: true
                    });
                    addedCount++;
                }
            });

            alert(`Proceso completado:\n- ${addedCount} palabras añadidas.\n- ${rejectedCount} rechazadas (compuestas: espacios/guiones).\n- ${dupCount} duplicadas ignoradas.`);
            renderWords();
        }

        await Utils.saveDB(db);
        document.getElementById('edit-modal').classList.remove('active');
        showIndicator();
    }

    // --- STATS TAB ---
    function renderStats() {
        const hist = db.historial_puntuaciones || [];
        document.getElementById('stat-total-games').textContent = hist.length;
        
        const avg = hist.length > 0 ? Math.round(hist.reduce((acc, h) => acc + h.puntos, 0) / hist.length) : 0;
        document.getElementById('stat-avg-score').textContent = avg;
        document.getElementById('stat-total-words').textContent = db.palabras.length;

        const canvas = document.getElementById('statsChart');
        if (hist.length > 0 && canvas && typeof Chart !== 'undefined') {
            const ctx = canvas.getContext('2d');
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: hist.slice(0, 10).reverse().map((h, i) => `Partida ${i+1}`),
                    datasets: [{
                        label: 'Puntuación',
                        data: hist.slice(0, 10).reverse().map(h => h.puntos),
                        borderColor: db.configuracion.colores_magenta,
                        tension: 0.1
                    }]
                }
            });
        } else if (canvas && hist.length > 0 && typeof Chart === 'undefined') {
            canvas.replaceWith(Object.assign(document.createElement('p'), {
                textContent: 'Gráfico no disponible (Chart.js). Las estadísticas numéricas sí están OK.',
                style: 'margin-top:20px;color:#666;'
            }));
        }
    }

    function showIndicator() {
        const ind = document.getElementById('save-indicator');
        if (!ind) return;
        ind.textContent = 'Guardado local';
        ind.style.display = 'block';
        setTimeout(() => ind.style.display = 'none', 2000);
    }

    if (window.MoroGamesAdmin) {
        MoroGamesAdmin.bindGate({
            loginId: 'login-screen',
            panelId: 'admin-app',
            inputId: 'admin-pass',
            buttonId: 'login-btn',
            errorId: 'admin-pass-error',
            panelDisplay: 'block',
            onUnlock: () => { init(); }
        });
    } else {
        const panel = document.getElementById('admin-app');
        if (panel) { panel.hidden = false; panel.style.display = 'block'; }
        init();
    }
});
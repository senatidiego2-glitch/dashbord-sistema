(function() {
    'use strict';

    let remotoChartInstance = null;
    let remotoTrendInstance = null;
    let originalData = null;
    let currentFilteredIncidencias = [];
    window.ticketsHistoricos = []; // GLOBAL: Para Estadística General y Personal

    // Cargar configuración desde localStorage o usar el default
    const DEFAULT_CONFIG = {
        asignaciones: {
            "Angel@overskull.pe": "Angel Huarcaya",
            "cristhianj@overskull.pe": "Cristian Soporte",
            "joaquinoc@overskull.pe": "Joaquin Olivares",
            "jhoseph@overskull.pe": "Joseph Carbajal",
            "rafael@overskull.pe": "Rafael Soporte",
            "diego@overskull.pe": "Diego Ccallo",
            "leonardo@overskull.pe": "Leonardo Kevin"
        },
        empleados: ["Angel Huarcaya", "Cristian Soporte", "Joaquin Olivares", "Joseph Carbajal", "Rafael Soporte", "Diego Ccallo", "Leonardo Kevin"]
    };

    let remoteConfig = {};
    try {
        const saved = localStorage.getItem('support_remoto_config');
        remoteConfig = saved ? JSON.parse(saved) : DEFAULT_CONFIG;
        
        // Autocorrección: Si faltan los nuevos empleados en la config guardada, forzamos actualización
        const missingNewStaff = ["Rafael Soporte", "Diego Ccallo", "Leonardo Kevin"].some(n => !remoteConfig.empleados.includes(n));
        if (missingNewStaff) {
            remoteConfig = DEFAULT_CONFIG;
            saveRemoteConfig();
        }
    } catch (e) {
        remoteConfig = DEFAULT_CONFIG;
    }

    function saveRemoteConfig() {
        localStorage.setItem('support_remoto_config', JSON.stringify(remoteConfig));
    }

    function initSoporteRemoto() {
        const view = document.getElementById('soporte-remoto-view');
        if (!view || view.style.display === 'none') return;

        setupFilterListeners();
        setupStatsListener();

        if (originalData) {
            applyFilters();
            return;
        }
    // ... rest of initSoporteRemoto
        document.getElementById('remotoLista').innerHTML = '<p style="color: #94a3b8; text-align: center;">Cargando...</p>';

        const currentOrigin = window.location.origin;
        const proxyInput = document.getElementById('proxyUrlConfig');
        const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : currentOrigin;

        fetch(proxyUrl + '/api/remoto/estadisticas')
            .then(r => r.json())
            .then(data => {
                if (!data.ok) {
                    const detail = data.error ? ' (' + data.error + ')' : '';
                    document.getElementById('remotoLista').innerHTML = '<p style="color: #ef4444; text-align: center;">Error al cargar datos' + detail + '</p>';
                    return;
                }
                originalData = data;

                // --- LOGS DE DEPURACIÓN (REQ 2) ---
                const incidencias = data.incidencias || [];
                console.log('📊 [DIAGNÓSTICO SOPORTE REMOTO]');
                console.log('Total de tickets cargados:', incidencias.length);
                console.log('Estructura del primer ticket:', incidencias[0]);
                console.log('Primeros 5 tickets:', incidencias.slice(0, 5));

                const emailsUnicos = {};
                incidencias.forEach(inc => {
                    // Probamos varios campos posibles según el análisis
                    const email = inc.owner || inc._assign || inc.modified_by || 'SIN_EMAIL';
                    emailsUnicos[email] = (emailsUnicos[email] || 0) + 1;
                });
                console.log('Emails únicos encontrados y conteo:', emailsUnicos);
                // ---------------------------------

                applyFilters();
            })
            .catch(e => {
                document.getElementById('remotoLista').innerHTML = '<p style="color: #ef4444; text-align: center;">Error de conexión: ' + e.message + '</p>';
            });
    }

    function setupFilterListeners() {
        const btnFiltrar = document.getElementById('btnFiltrarRemoto');
        const btnReset = document.getElementById('btnResetRemoto');
        const btnExport = document.getElementById('btnExportarRemotoExcel');

        if (btnFiltrar && !btnFiltrar.onclick) {
            btnFiltrar.onclick = applyFilters;
        }

        if (btnReset && !btnReset.onclick) {
            btnReset.onclick = () => {
                document.getElementById('remotoFilterFrom').value = '';
                document.getElementById('remotoFilterTo').value = '';
                document.getElementById('remotoStatusFilter').value = 'all';
                applyFilters();
            };
        }

        if (btnExport && !btnExport.onclick) {
            btnExport.onclick = exportarRemotoGeneralExcel;
        }
    }

    async function exportarRemotoGeneralExcel() {
        if (!currentFilteredIncidencias || currentFilteredIncidencias.length === 0) {
            alert("No hay datos para exportar en este momento");
            return;
        }

        try {
            // Cargar la librería XLSX si no está cargada
            if (typeof XLSX === 'undefined') {
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
                    script.onload = resolve;
                    script.onerror = reject;
                    document.head.appendChild(script);
                });
            }

            const wb = XLSX.utils.book_new();
            
            // Preparar los datos para la exportación
            const dataToExport = currentFilteredIncidencias.map(t => ({
                "ID Ticket": t.name || '---',
                "Fecha Creación": t.creation || '---',
                "Asunto": t.subject || t.description || 'Sin asunto',
                "Estado": t.status || '---',
                "Tipo": t.issue_type || '---',
                "Dueño/Gestor": t.owner || t.modified_by || '---',
                "Asignado a": t._assign || '---',
                "Etiquetas": t._user_tags || '---'
            }));

            const ws = XLSX.utils.json_to_sheet(dataToExport);
            
            // Configurar anchos de columna básicos
            const wscols = [
                {wch: 15}, // ID
                {wch: 20}, // Fecha
                {wch: 50}, // Asunto
                {wch: 12}, // Estado
                {wch: 20}, // Tipo
                {wch: 25}, // Dueño
                {wch: 25}, // Asignado
                {wch: 30}  // Tags
            ];
            ws['!cols'] = wscols;

            XLSX.utils.book_append_sheet(wb, ws, "Incidencias Remoto");

            // Nombre del archivo con la fecha actual o rango si existe
            const dateFrom = document.getElementById('remotoFilterFrom').value;
            const dateTo = document.getElementById('remotoFilterTo').value;
            let fileName = "Reporte_SoporteRemoto";
            
            if (dateFrom && dateTo) {
                fileName += `_${dateFrom}_a_${dateTo}`;
            } else {
                fileName += `_${new Date().toISOString().split('T')[0]}`;
            }
            
            XLSX.writeFile(wb, `${fileName}.xlsx`);

        } catch (e) {
            console.error("Error exportando Excel:", e);
            alert("Error al generar el Excel: " + e.message);
        }
    }

    function applyFilters() {
        if (!originalData) return;

        const dateFrom = document.getElementById('remotoFilterFrom').value;
        const dateTo = document.getElementById('remotoFilterTo').value;
        const status = document.getElementById('remotoStatusFilter').value;

        // Si el usuario ha seleccionado un rango de fechas, realizamos una consulta
        // directamente al servidor para obtener datos precisos y actualizados del ERP.
        // Esto permite que el módulo sea "actualizable" según la necesidad del usuario.
        if (dateFrom || dateTo) {
            document.getElementById('remotoLista').innerHTML = '<p style="color: #94a3b8; text-align: center;"><i class="fa-solid fa-circle-notch fa-spin"></i> Consultando registros en el rango seleccionado...</p>';
            
            const currentOrigin = window.location.origin;
            const proxyInput = document.getElementById('proxyUrlConfig');
            const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : currentOrigin;

            let url = `${proxyUrl}/api/remoto/estadisticas?`;
            if (dateFrom) url += `from=${dateFrom}&`;
            if (dateTo) url += `to=${dateTo}`;

            fetch(url)
                .then(r => r.json())
                .then(data => {
                    if (!data.ok) throw new Error(data.error);
                    
                    // Procesar los datos recibidos (que ya vienen filtrados por fecha desde el server)
                    renderFilteredResults(data.incidencias || [], status);
                })
                .catch(e => {
                    document.getElementById('remotoLista').innerHTML = '<p style="color: #ef4444; text-align: center;">Error al actualizar: ' + e.message + '</p>';
                });
            return;
        }

        // Si no hay fechas seleccionadas, usamos los datos cacheados (que por defecto traen todo el año actual)
        renderFilteredResults(originalData.incidencias || [], status);
    }

    function setupStatsListener() {
        const btn = document.getElementById('btnStatsRemotoPersonal');
        if (btn && !btn.onclick) {
            btn.onclick = openStatsRemotoPersonal;
        }
    }

    function openStatsRemotoPersonal() {
        const modal = document.getElementById('supportStaffModal');
        if (!modal) return;

        modal.classList.add('active');
        const modalTitle = modal.querySelector('h2');
        if (modalTitle) modalTitle.textContent = 'Estadística Personal - Soporte Remoto';

        const grid = document.getElementById('supportStaffCards');
        const detail = document.getElementById('supportStaffDetail');
        if (detail) detail.innerHTML = '<p style="color: #94a3b8; text-align: center; padding: 20px;"><i class="fa-solid fa-circle-notch fa-spin"></i> Cargando historial de tickets 2026...</p>';

        const filters = modal.querySelector('.support-date-filters');
        if (filters) filters.style.display = 'none';

        // Variables de estado local para el modal
        let currentMonth = new Date().getMonth() + 1;
        let currentYear = new Date().getFullYear();

        // NUEVO: Cargar datos históricos solo si no los tenemos
        const proxyUrl = (document.getElementById('proxyUrlConfig')?.value.trim()) || window.location.origin;
        
        fetch(`${proxyUrl}/api/remoto/estadistica-personal`)
            .then(r => r.json())
            .then(data => {
                if (data.ok) {
                    ticketsHistoricos = data.incidencias || [];
                    console.log(`✅ Historial cargado: ${ticketsHistoricos.length} tickets`);
                    calculateAndRender();
                } else {
                    throw new Error(data.error);
                }
            })
            .catch(e => {
                console.error("Error cargando historial:", e);
                if (grid) grid.innerHTML = `<p style="color: #ef4444; text-align: center;">Error al cargar historial: ${e.message}</p>`;
            });

        function calculateAndRender() {
            // USAR ticketsHistoricos en lugar de la vista actual
            const incidencias = ticketsHistoricos;
            
            // --- LOG DETALLADO POR EMAIL (PARA PARIDAD CON ERP) ---
            const emailStats = {};
            
            // Filtrar tickets por mes usando SOLO creation y UTC para evitar desfases
            const filteredByMonth = incidencias.filter(inc => {
                const fechaStr = inc.creation;
                if (!fechaStr) return false;
                
                const [datePart] = fechaStr.split(' ');
                const [year, month, day] = datePart.split('-');
                const fechaTicketUTC = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
                
                return (fechaTicketUTC.getUTCMonth() + 1) === currentMonth && fechaTicketUTC.getUTCFullYear() === currentYear;
            });

            filteredByMonth.forEach(inc => {
                const possibleEmails = new Set();
                if (inc.owner) possibleEmails.add(inc.owner);
                if (inc.modified_by) possibleEmails.add(inc.modified_by);
                
                if (inc._assign) {
                    try {
                        const assignedList = JSON.parse(inc._assign);
                        if (Array.isArray(assignedList)) {
                            assignedList.forEach(e => possibleEmails.add(e));
                        } else if (typeof assignedList === 'string') {
                            possibleEmails.add(assignedList);
                        }
                    } catch (e) {
                        possibleEmails.add(inc._assign);
                    }
                }

                // Identificar el email que realmente tiene el mapeo o el primero encontrado
                let finalEmail = 'SIN_EMAIL';
                let mappedName = '--- SIN ASIGNAR ---';
                
                for (let rawEmail of possibleEmails) {
                    const email = rawEmail.trim().replace(/[\[\]"]/g, '');
                    if (!email) continue;
                    
                    finalEmail = email;
                    // Búsqueda de mapeo (exacta o lower)
                    if (remoteConfig.asignaciones[email]) {
                        mappedName = remoteConfig.asignaciones[email];
                        break;
                    } else {
                        const emailLower = email.toLowerCase();
                        for (const [key, value] of Object.entries(remoteConfig.asignaciones)) {
                            if (key.toLowerCase() === emailLower) {
                                mappedName = value;
                                break;
                            }
                        }
                    }
                }

                if (!emailStats[finalEmail]) {
                    emailStats[finalEmail] = { count: 0, mapped: mappedName };
                }
                emailStats[finalEmail].count++;
            });

            console.log("%c📊 DESGLOSE POR EMAIL (" + new Date(2026, currentMonth-1).toLocaleString('es-ES', {month:'long'}).toUpperCase() + " " + currentYear + "):", "color: #3b82f6; font-weight: bold; font-size: 1.1rem;");
            console.table(Object.entries(emailStats).map(([email, data]) => ({
                "Email": email,
                "Tickets": data.count,
                "Empleado Asignado": data.mapped
            })).sort((a,b) => b.Tickets - a.Tickets));
            // --------------------------------------------------------

            // --- LOG INTERNO DE DEPURACIÓN ---
            console.log(`🔍 Iniciando cálculo para Mes: ${currentMonth}, Año: ${currentYear}`);
            console.log(`Tickets totales disponibles: ${incidencias.length}`);
            console.log(`Tickets del mes (${currentMonth}/${currentYear}) usando 'creation': ${filteredByMonth.length}`);

            // Inicializar estadísticas solo para los empleados definidos
            const stats = {};
            remoteConfig.empleados.forEach(name => {
                stats[name] = { nombre: name, total: 0, resueltos: 0, pendientes: 0, tickets: [], emails: [] };
            });

            // Mapear emails a empleados para mostrar en la tabla de gestión
            Object.entries(remoteConfig.asignaciones).forEach(([email, name]) => {
                if (stats[name]) stats[name].emails.push(email);
            });

            // Procesar incidencias filtradas
            filteredByMonth.forEach(inc => {
                // ... lógica de identificación de gestor ...
                let gestorNombre = null;
                const possibleEmails = new Set();
                if (inc.owner) possibleEmails.add(inc.owner);
                if (inc.modified_by) possibleEmails.add(inc.modified_by);
                
                if (inc._assign) {
                    try {
                        const assignedList = JSON.parse(inc._assign);
                        if (Array.isArray(assignedList)) assignedList.forEach(e => possibleEmails.add(e));
                    } catch (e) {}
                }

                for (let email of possibleEmails) {
                    const cleanEmail = email.trim().replace(/[\[\]"]/g, '');
                    if (remoteConfig.asignaciones[cleanEmail]) {
                        gestorNombre = remoteConfig.asignaciones[cleanEmail];
                        break;
                    } else {
                        const low = cleanEmail.toLowerCase();
                        for (let [k, v] of Object.entries(remoteConfig.asignaciones)) {
                            if (k.toLowerCase() === low) {
                                gestorNombre = v;
                                break;
                            }
                        }
                    }
                    if (gestorNombre) break;
                }

                if (gestorNombre && stats[gestorNombre]) {
                    const target = stats[gestorNombre];
                    target.total++;
                    target.tickets.push(inc);

                    const s = (inc.status || '').toLowerCase();
                    const isResolved = ['resolved', 'resuelto', 'solucionado', 'closed', 'cerrado'].includes(s);
                    if (isResolved) target.resueltos++;
                    else target.pendientes++;
                }
            });

            const allStats = remoteConfig.empleados.map(n => stats[n]);

            // Renderizado
            let html = `
            <div class="glass" style="padding: 20px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 15px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <h3 style="margin: 0; color: #fff;">Resumen por Empleado</h3>
                        <select id="modalStatsMonth" class="glass-select" style="padding: 4px 8px; font-size: 0.85rem;">
                            ${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => `<option value="${m}" ${m === currentMonth ? 'selected' : ''}>${new Date(2026, m-1).toLocaleString('es-ES', {month:'long'})}</option>`).join('')}
                        </select>
                        <input type="number" id="modalStatsYear" class="glass-select" value="${currentYear}" style="width: 70px; padding: 4px 8px; font-size: 0.85rem;">
                    </div>
                    <button id="btnManageStaff" class="glass" style="padding: 8px 16px; background: rgba(59, 130, 246, 0.1); border: 1px solid #3b82f6; color: #3b82f6; border-radius: 8px; cursor: pointer;">
                        <i class="fa-solid fa-users-gear"></i> Gestionar Personal
                    </button>
                    <button id="btnDiagnosticRemoto" class="glass" style="padding: 8px 16px; background: rgba(139, 92, 246, 0.1); border: 1px solid #8b5cf6; color: #a78bfa; border-radius: 8px; cursor: pointer;">
                        <i class="fa-solid fa-microscope"></i> Diagnóstico de Datos
                    </button>
                </div>

                <div id="diagnosticSection" class="glass" style="padding: 15px; margin-bottom: 20px; display: none; background: rgba(139, 92, 246, 0.05); border: 1px solid rgba(139, 92, 246, 0.2);">
                    <h4 style="margin: 0 0 10px 0; color: #a78bfa;">Resultados del Diagnóstico</h4>
                    <div id="diagnosticResults" style="font-size: 0.85rem; color: #94a3b8;"></div>
                </div>

                <table class="tickets-table" style="width: 100%;">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Empleado</th>
                            <th style="text-align: center;">Tickets (${new Date(2026, currentMonth-1).toLocaleString('es-ES', {month:'long'})})</th>
                            <th style="text-align: center;">Resueltos</th>
                            <th style="text-align: center;">Pendientes</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allStats.map(s => `
                            <tr>
                                <td><b style="color: #60a5fa;">${s.nombre}</b></td>
                                <td style="text-align: center;">${s.total}</td>
                                <td style="text-align: center; color: #22c55e;">${s.resueltos}</td>
                                <td style="text-align: center; color: #f59e0b;">${s.pendientes}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div style="margin-top: 25px; display: flex; justify-content: flex-end;">
                    <button id="btnExportRemotoPersonalExcel" class="glass" style="padding: 10px 25px; background: #22c55e; color: white; border: none; cursor: pointer; border-radius: 8px; font-weight: 600; display: flex; align-items: center; gap: 10px;">
                        <i class="fa-solid fa-file-excel"></i> Exportar a Excel Detallado
                    </button>
                </div>
            </div>

            <!-- SECCIÓN DE GESTIÓN -->
            <div id="staffManagementSection" class="glass" style="padding: 20px; display: none; border-top: 2px solid rgba(59,130,246,0.3);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0; color: #fff;"><i class="fa-solid fa-users-gear"></i> Gestión de Personal y Asignaciones</h3>
                    <button id="btnSaveConfig" class="glass" style="padding: 6px 15px; background: #22c55e; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        [Guardar Cambios]
                    </button>
                </div>

                <div style="margin-bottom: 20px; display: flex; gap: 10px;">
                    <input type="text" id="newEmpName" placeholder="Nombre de nuevo empleado" class="glass-select" style="flex: 1; padding: 8px;">
                    <button id="btnAddEmp" class="glass" style="padding: 8px 15px; background: #3b82f6; color: white; border: none; border-radius: 6px;">
                        <i class="fa-solid fa-plus"></i> Agregar Empleado
                    </button>
                </div>

                <div style="overflow-x: auto;">
                    <table class="tickets-table" style="width: 100%;">
                        <thead>
                            <tr>
                                <th style="text-align: left; width: 30%;">Empleado</th>
                                <th style="text-align: left;">Emails Asignados (del ERP)</th>
                                <th style="text-align: center; width: 100px;">Tickets Mes</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${remoteConfig.empleados.map(name => {
                                const stat = stats[name] || { total: 0 };
                                const emails = Object.entries(remoteConfig.asignaciones)
                                    .filter(([email, emp]) => emp === name)
                                    .map(([email]) => email);

                                return `
                                <tr>
                                    <td style="vertical-align: top;">
                                        <b style="color: #60a5fa;">${name}</b>
                                    </td>
                                    <td>
                                        <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 5px;">
                                            ${emails.map(email => `
                                                <span class="glass" style="padding: 2px 8px; font-size: 0.75rem; background: rgba(255,255,255,0.05); display: flex; align-items: center; gap: 5px;">
                                                    ${email}
                                                    <i class="fa-solid fa-xmark unassign-email" data-email="${email}" style="cursor: pointer; color: #ef4444;"></i>
                                                </span>
                                            `).join('')}
                                        </div>
                                        <div style="display: flex; gap: 5px;">
                                            <input type="text" placeholder="Asignar email..." class="glass-select assign-email-input" data-emp="${name}" style="padding: 4px 8px; font-size: 0.75rem; flex: 1;">
                                            <button class="glass btn-assign-email" data-emp="${name}" style="padding: 4px 8px; background: rgba(59,130,246,0.2); color: #60a5fa; border: 1px solid #3b82f6; font-size: 0.75rem;">
                                                Asignar
                                            </button>
                                        </div>
                                    </td>
                                    <td style="text-align: center; vertical-align: top;">
                                        <div style="font-weight: bold; color: #60a5fa; margin-bottom: 5px;">${stat.total}</div>
                                        <button class="btnDeleteEmp" data-name="${name}" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1.1rem;">
                                            <i class="fa-solid fa-trash-can"></i>
                                        </button>
                                    </td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            `;


            if (grid) {
                grid.style.display = 'block';
                grid.innerHTML = html;
            }

            // --- BINDING DE EVENTOS ---

            // Filtros de Mes/Año
            document.getElementById('modalStatsMonth').onchange = (e) => {
                currentMonth = parseInt(e.target.value);
                calculateAndRender();
            };
            document.getElementById('modalStatsYear').oninput = (e) => {
                currentYear = parseInt(e.target.value);
                calculateAndRender();
            };

            // Mostrar/Ocultar Gestión
            document.getElementById('btnManageStaff').onclick = () => {
                const sec = document.getElementById('staffManagementSection');
                sec.style.display = sec.style.display === 'none' ? 'block' : 'none';
                if (sec.style.display === 'block') sec.scrollIntoView({ behavior: 'smooth' });
            };

            // Guardar Cambios
            document.getElementById('btnSaveConfig').onclick = () => {
                saveRemoteConfig();
                alert('Configuración guardada correctamente.');
                calculateAndRender();
            };

            // Agregar Empleado
            document.getElementById('btnAddEmp').onclick = () => {
                const name = document.getElementById('newEmpName').value.trim();
                if (name && !remoteConfig.empleados.includes(name)) {
                    remoteConfig.empleados.push(name);
                    document.getElementById('newEmpName').value = '';
                    calculateAndRender();
                }
            };

            // Eliminar Empleado
            document.querySelectorAll('.btnDeleteEmp').forEach(btn => {
                btn.onclick = () => {
                    const name = btn.getAttribute('data-name');
                    if (confirm(`¿Eliminar a "${name}"? Se quitarán sus asignaciones.`)) {
                        remoteConfig.empleados = remoteConfig.empleados.filter(n => n !== name);
                        // Limpiar asignaciones
                        for (let email in remoteConfig.asignaciones) {
                            if (remoteConfig.asignaciones[email] === name) {
                                delete remoteConfig.asignaciones[email];
                            }
                        }
                        calculateAndRender();
                    }
                };
            });

            // Asignar Email
            document.querySelectorAll('.btn-assign-email').forEach(btn => {
                btn.onclick = () => {
                    const empName = btn.getAttribute('data-emp');
                    const input = document.querySelector(`.assign-email-input[data-emp="${empName}"]`);
                    const email = input.value.trim().toLowerCase();
                    if (email) {
                        remoteConfig.asignaciones[email] = empName;
                        calculateAndRender();
                    }
                };
            });

            // Desasignar Email
            document.querySelectorAll('.unassign-email').forEach(icon => {
                icon.onclick = () => {
                    const email = icon.getAttribute('data-email');
                    delete remoteConfig.asignaciones[email];
                    calculateAndRender();
                };
            });

            // Exportar Excel
            document.getElementById('btnExportRemotoPersonalExcel').onclick = () => exportarExcelSoporteRemoto(allStats, currentMonth, currentYear);

            // Diagnóstico de Datos (REQ 3)
            document.getElementById('btnDiagnosticRemoto').onclick = () => {
                const diagSection = document.getElementById('diagnosticSection');
                const diagResults = document.getElementById('diagnosticResults');
                diagSection.style.display = diagSection.style.display === 'none' ? 'block' : 'none';

                if (diagSection.style.display === 'block') {
                    const monthTickets = currentFilteredIncidencias.filter(inc => {
                        const date = new Date(inc.creation);
                        return (date.getMonth() + 1) === currentMonth && date.getFullYear() === currentYear;
                    });

                    const emailsFound = {};
                    monthTickets.forEach(inc => {
                        const e = (inc.owner || inc._assign || inc.modified_by || 'SIN_EMAIL').toLowerCase();
                        emailsFound[e] = (emailsFound[e] || 0) + 1;
                    });

                    let diagHtml = `<p><b>Tickets en ${new Date(2026, currentMonth-1).toLocaleString('es-ES', {month:'long'})}:</b> ${monthTickets.length}</p>`;
                    diagHtml += `<table style="width:100%; border-collapse: collapse; margin-top: 10px;">
                        <thead><tr style="border-bottom: 1px solid #334155;"><th style="text-align:left;">Email/Campo detectado</th><th style="text-align:center;">Tickets</th></tr></thead>
                        <tbody>`;
                    
                    Object.entries(emailsFound).sort((a,b) => b[1] - a[1]).forEach(([email, count]) => {
                        diagHtml += `<tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <td style="padding: 5px 0;">${email}</td>
                            <td style="text-align:center;">${count}</td>
                        </tr>`;
                    });
                    diagHtml += `</tbody></table>`;
                    diagResults.innerHTML = diagHtml;
                }
            };
        }

        calculateAndRender();
    }

    async function exportarExcelSoporteRemoto(allStats, month, year) {
        try {
            if (typeof XLSX === 'undefined') {
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
                    script.onload = resolve;
                    script.onerror = reject;
                    document.head.appendChild(script);
                });
            }

            const wb = XLSX.utils.book_new();
            const monthName = new Date(2026, month-1).toLocaleString('es-ES', {month:'long'}).toUpperCase();

            // Hoja Resumen
            const resumenData = allStats.map(s => ({
                "Empleado": s.nombre,
                "Tickets": s.total,
                "Resueltos": s.resueltos,
                "Pendientes": s.pendientes
            }));
            const wsResumen = XLSX.utils.json_to_sheet(resumenData);
            XLSX.utils.book_append_sheet(wb, wsResumen, "RESUMEN " + monthName);

            // Hojas por trabajador (Solo si tienen tickets)
            allStats.forEach(stat => {
                if (stat.tickets.length === 0) return;

                const detailData = stat.tickets.map(t => ({
                    "ID Ticket": t.name || '---',
                    "Fecha Apertura": t.opening_date || t.creation || '---',
                    "Asunto": t.subject || t.description || 'Sin asunto',
                    "Estado": t.status || '---',
                    "Gestor (ERP)": t.owner || t._assign || '---',
                    "Cliente/Empresa": t.customer || t.contact || '---'
                }));

                const wsDetail = XLSX.utils.json_to_sheet(detailData);
                const sheetName = stat.nombre.substring(0, 31).replace(/[\[\]\*\?\/\\]/g, ''); // Limpiar caracteres inválidos
                XLSX.utils.book_append_sheet(wb, wsDetail, sheetName);
            });

            const fileName = `Reporte_SoporteRemoto_${monthName}_${year}.xlsx`;
            XLSX.writeFile(wb, fileName);

        } catch (e) {
            console.error("Error exportando Excel:", e);
            alert("Error al generar el Excel: " + e.message);
        }
    }

    function renderFilteredResults(incidencias, status) {
        let filteredIncidencias = [...incidencias];

        // Filtro local adicional por estado
        if (status !== 'all') {
            filteredIncidencias = filteredIncidencias.filter(i => (i.status || '') === status);
        }

        currentFilteredIncidencias = filteredIncidencias;

        // Recalcular estadísticas para la vista actual
        const stats = {
            total: filteredIncidencias.length,
            estados: {}
        };

        filteredIncidencias.forEach(i => {
            const s = i.status || 'Sin estado';
            stats.estados[s] = (stats.estados[s] || 0) + 1;
        });

        const dataToRender = {
            ok: true,
            total: stats.total,
            incidencias: filteredIncidencias,
            stats: stats
        };

        renderRemoto(dataToRender);
    }

    function renderRemoto(data) {
        const incidencias = data.incidencias || [];
        const total = data.total || 0;

        // Mejorar el conteo de estados para que sea más robusto y coincida con el ERP
        const resueltas = incidencias.filter(i => {
            const s = (i.status || '').toLowerCase();
            return s === 'resolved' || s === 'resuelto' || s === 'solucionado';
        }).length;

        const abiertas = incidencias.filter(i => {
            const s = (i.status || '').toLowerCase();
            return s === 'open' || s === 'abierto' || s === 'revisando' || s === 'pendiente';
        }).length;

        const cerradas = incidencias.filter(i => {
            const s = (i.status || '').toLowerCase();
            return s === 'closed' || s === 'cerrado';
        }).length;

        document.getElementById('remotoTotal').textContent = total;
        document.getElementById('remotoResueltas').textContent = resueltas;
        document.getElementById('remotoAbiertas').textContent = abiertas;
        document.getElementById('remotoCerradas').textContent = cerradas;

        const lista = document.getElementById('remotoLista');
        const recientes = incidencias.sort((a, b) => new Date(b.creation) - new Date(a.creation)).slice(0, 50);

        if (recientes.length === 0) {
            lista.innerHTML = '<p style="color: #94a3b8; text-align: center;">No se encontraron incidencias en este rango</p>';
        } else {
            let html = '';
            recientes.forEach(inc => {
                const fecha = new Date(inc.creation).toLocaleDateString('es-PE');
                const tipo = inc.issue_type || 'General';
                const asunto = inc.subject || inc.description || 'Sin asunto';
                const estado = inc.status || 'Sin estado';
                const estadoColor = estado === 'Open' ? '#3b82f6' : estado === 'Resolved' || estado === 'Closed' ? '#22c55e' : '#f59e0b';
                const estadoBadge = estado === 'Open' ? 'badge-open' : estado === 'Replied' ? 'badge-replied' : estado === 'Hold' ? 'badge-hold' : 'badge-resolved';
                const tags = inc._user_tags || '';
                const tieneTag = tags.includes('Abastecimiento');
                html += '<div class="remoto-list-item">' +
                    '<div style="display: flex; justify-content: space-between; align-items: center;">' +
                    '<span class="remoto-id">#' + (inc.name || '') + '</span>' +
                    '<span class="remoto-fecha">' + fecha + '</span>' +
                    '</div>' +
                    '<div class="remoto-asunto">' + asunto.substring(0, 120) + '</div>' +
                    '<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">' +
                    '<span class="remoto-tipo"><i class="fa-solid fa-tag"></i> ' + tipo + '</span>' +
                    '<span class="remoto-estado ' + estadoBadge + '"><i class="fa-solid fa-circle"></i> ' + estado + '</span>';
                if (tieneTag) {
                    html += '<span class="remoto-badge-abastecimiento">Abastecimiento</span>';
                }
                html += '</div></div>';
            });
            lista.innerHTML = html;
        }

        const estados = data.stats?.estados || {};
        const labels = Object.keys(estados);
        const values = Object.values(estados);
        const colors = {
            'Open': '#3b82f6',
            'Replied': '#f59e0b',
            'Resolved': '#22c55e',
            'Closed': '#64748b',
            'Hold': '#ef4444'
        };

        if (remotoChartInstance) remotoChartInstance.destroy();
        const ctx = document.getElementById('remotoChart');
        if (ctx) {
            remotoChartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: values,
                        backgroundColor: labels.map(l => colors[l] || '#8b5cf6'),
                        borderWidth: 0,
                        hoverOffset: 8
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    cutout: '62%',
                    plugins: {
                        legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 6, font: { size: 10 } } }
                    }
                }
            });
        }

        renderTrendChart(data);
    }

    function renderTrendChart(data) {
        const incidencias = data.incidencias || [];
        const trendMap = {};

        incidencias.forEach(inc => {
            if (!inc.creation) return;
            const dia = new Date(inc.creation).getDate();
            if (!trendMap[dia]) trendMap[dia] = { abastecimiento: 0, sinDerivaciones: 0 };
            const tags = inc._user_tags || '';
            if (tags.includes('Abastecimiento')) {
                trendMap[dia].abastecimiento++;
            } else {
                trendMap[dia].sinDerivaciones++;
            }
        });

        const days = Object.keys(trendMap).sort((a, b) => a - b);
        const abastecimientoData = days.map(d => trendMap[d].abastecimiento);
        const sinDerivData = days.map(d => trendMap[d].sinDerivaciones);

        if (remotoTrendInstance) remotoTrendInstance.destroy();
        const ctx = document.getElementById('remotoTrendChart');
        if (!ctx || days.length === 0) return;

        const maxVal = Math.max(...abastecimientoData, ...sinDerivData, 1);

        remotoTrendInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: days,
                datasets: [
                    {
                        label: 'Abastecimiento',
                        data: abastecimientoData,
                        backgroundColor: '#0ea5e9',
                        borderRadius: 4,
                        borderSkipped: false
                    },
                    {
                        label: 'Sin derivaciones',
                        data: sinDerivData,
                        backgroundColor: '#22c55e',
                        borderRadius: 4,
                        borderSkipped: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 17, 24, 0.95)',
                        titleColor: '#e2e8f0',
                        bodyColor: '#94a3b8',
                        borderColor: 'rgba(102, 126, 234, 0.3)',
                        borderWidth: 1,
                        padding: 10,
                        callbacks: {
                            label: function(ctx) {
                                return ctx.dataset.label + ': ' + ctx.parsed.y + ' incidencias';
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#64748b', font: { size: 9 } }
                    },
                    y: {
                        beginAtZero: true,
                        max: maxVal + 2,
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#64748b', font: { size: 9 }, stepSize: 1 }
                    }
                }
            }
        });
    }

    window.initSoporteRemoto = initSoporteRemoto;
})();

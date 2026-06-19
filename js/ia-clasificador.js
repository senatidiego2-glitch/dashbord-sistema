(function() {
    'use strict';

    let clasificaciones = {};
    let gruposData = [];

    function initClasificacionIA() {
        const view = document.getElementById('clasificacion-ia-view');
        if (!view || view.style.display === 'none') return;

        const hoy = new Date();
        const anioActual = hoy.getFullYear();
        const mesActual = hoy.getMonth() + 1;

        const anioInput = document.getElementById('clasifAnio');
        const mesSelect = document.getElementById('clasifMes');
        if (anioInput) anioInput.value = String(anioActual);
        if (mesSelect && !mesSelect.value) {
            mesSelect.value = String(mesActual);
        }

        renderIncidenciasDelMes();
    }

    function renderIncidenciasDelMes() {
        const tbody = document.getElementById('clasifIncidenciasBody');
        const contador = document.getElementById('clasifContador');
        if (!tbody) return;

        const anio = document.getElementById('clasifAnio')?.value || '2026';
        const mes = document.getElementById('clasifMes')?.value || String(new Date().getMonth() + 1);
        const mesPad = String(parseInt(mes)).padStart(2, '0');
        const prefix = `${anio}-${mesPad}`;

        let tickets = [];
        if (typeof globalTickets !== 'undefined' && Array.isArray(globalTickets)) {
            tickets = globalTickets.filter(t => {
                const d = t.creation || t.created_at || '';
                return d.startsWith(prefix);
            });
        }

        if (contador) {
            contador.textContent = tickets.length + ' incidencias';
        }

        if (tickets.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 30px; color: #64748b;"><i class="fa-solid fa-inbox"></i> No hay incidencias para este período</td></tr>';
            return;
        }

        const estadoColors = { 'Abierto': '#3b82f6', 'Revisando': '#f59e0b', 'Resuelto': '#22c55e', 'Cerrado': '#64748b', 'Pendiente de Confirmacion': '#8b5cf6', 'Pendiente de Informacion': '#ef4444' };
        const etqColors = { 'ESCALA': '#ef4444', 'ESCALO': '#f59e0b', 'NO ESCALA': '#22c55e' };

        tbody.innerHTML = tickets.map((t, i) => {
            const est = t.estado || 'Desconocido';
            const color = estadoColors[est] || '#94a3b8';
            const fecha = (t.creation || t.created_at || '').substring(0, 10);
            let tags = [];
            if (t._user_tags) {
                tags = t._user_tags.split(',').map(s => s.trim()).filter(Boolean);
            }
            const etqHtml = tags.map(tag => {
                const tc = etqColors[tag] || '#8b5cf6';
                return '<span style="display:inline-block;background:' + tc + '20;color:' + tc + ';padding:2px 8px;border-radius:10px;font-size:0.7rem;margin:1px 2px;font-weight:500;">' + tag + '</span>';
            }).join('') || '<span style="color:#475569;font-size:0.75rem;">—</span>';
            return '<tr>' +
                '<td style="padding: 10px; font-family: monospace; color: #60a5fa;">' + (t.name || '---') + '</td>' +
                '<td style="padding: 10px; max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #e2e8f0;">' + (t.asunto || t.subject || 'Sin asunto') + '</td>' +
                '<td style="padding: 10px;"><span style="color: ' + color + '; font-weight: 500;">' + est + '</span></td>' +
                '<td style="padding: 10px; color: #94a3b8;">' + (t.tipo_de_problema || t.issue_type || '-') + '</td>' +
                '<td style="padding: 10px; color: #94a3b8;">' + fecha + '</td>' +
                '<td style="padding: 10px;">' + etqHtml + '</td>' +
                '</tr>';
        }).join('');
    }

    document.getElementById('clasifAnio')?.addEventListener('change', renderIncidenciasDelMes);
    document.getElementById('clasifMes')?.addEventListener('change', renderIncidenciasDelMes);

    document.addEventListener('DOMContentLoaded', function() {
        const btnClasificar = document.getElementById('btnClasificar');
        const btnAplicarTodas = document.getElementById('btnAplicarTodas');
        const btnSimular = document.getElementById('btnSimular');
        const btnVolver = document.getElementById('btnVolverIncidencias');

        if (btnClasificar) {
            btnClasificar.addEventListener('click', ejecutarClasificacion);
        }
        if (btnSimular) {
            btnSimular.addEventListener('click', ejecutarSimulacion);
        }
        if (btnVolver) {
            btnVolver.addEventListener('click', volverAIncidencias);
        }

        if (btnAplicarTodas) {
            btnAplicarTodas.addEventListener('click', aplicarTodasEtiquetas);
        }
    });

    function ejecutarClasificacion() {
        const btn = document.getElementById('btnClasificar');
        const status = document.getElementById('clasifStatus');
        const resultados = document.getElementById('clasifResultados');
        const gruposContainer = document.getElementById('clasifGrupos');

        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Clasificando...';
        status.textContent = 'Preparando incidencias...';
        status.style.color = '#f59e0b';

        let tickets = [];
        if (typeof globalTickets !== 'undefined' && Array.isArray(globalTickets)) {
            tickets = globalTickets;
        } else {
            status.textContent = 'Esperando datos de incidencias...';
            setTimeout(ejecutarClasificacion, 2000);
            return;
        }
        if (tickets.length === 0) {
            status.textContent = 'No hay incidencias cargadas para clasificar';
            status.style.color = '#ef4444';
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-robot"></i> Clasificar con IA';
            return;
        }

        const anio = document.getElementById('clasifAnio')?.value || '2026';
        const mes = document.getElementById('clasifMes')?.value;
        if (mes) {
            const mesPad = String(parseInt(mes)).padStart(2, '0');
            tickets = tickets.filter(t => {
                const d = t.creation || t.created_at || '';
                return d.startsWith(`${anio}-${mesPad}`);
            });
        }
        if (tickets.length === 0) {
            status.textContent = 'No hay incidencias para el período seleccionado';
            status.style.color = '#f59e0b';
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-robot"></i> Clasificar con IA';
            return;
        }
        status.textContent = 'Clasificando ' + tickets.length + ' incidencias del mes seleccionado con IA...';

        fetch('/api/clasificar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incidencias: tickets })
        })
        .then(r => r.json())
        .then(data => {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-robot"></i> Clasificar con IA';

            if (!data.ok) {
                status.textContent = 'Error: ' + (data.error || 'Error desconocido');
                status.style.color = '#ef4444';
                return;
            }

            status.textContent = 'Clasificación completada - ' + data.total_grupos + ' grupos analizados';
            status.style.color = '#22c55e';
            document.getElementById('clasifModo').textContent = '';
            resultados.style.display = 'block';

            const conteo = data.conteo || {};
            document.getElementById('conteoEscala').textContent = conteo.ESCALA?.incidencias || 0;
            document.getElementById('conteoEscalo').textContent = conteo.ESCALO?.incidencias || 0;
            document.getElementById('conteoNoEscala').textContent = conteo['NO ESCALA']?.incidencias || 0;

            clasificaciones = data.clasificaciones || {};
            gruposData = [];

            let html = '';
            const orden = ['ESCALA', 'ESCALO', 'NO ESCALA'];
            const colores = { 'ESCALA': '#ef4444', 'ESCALO': '#f59e0b', 'NO ESCALA': '#22c55e' };
            const iconos = { 'ESCALA': 'fa-circle-exclamation', 'ESCALO': 'fa-arrow-up', 'NO ESCALA': 'fa-check-circle' };

            orden.forEach(etq => {
                const grupos = Object.entries(clasificaciones).filter(([, info]) => info.etiqueta === etq);
                if (grupos.length === 0) return;

                html += '<div class="glass" style="margin-bottom: 16px; padding: 16px; border-left: 4px solid ' + colores[etq] + ';">' +
                    '<div style="display: flex; justify-content: space-between; align-items: center; cursor: pointer;" onclick="toggleGrupo(\'' + etq + '\')">' +
                    '<h3 style="color: ' + colores[etq] + '; margin: 0;"><i class="fa-solid ' + iconos[etq] + '"></i> ' + etq + ' <span style="font-size: 0.8rem; color: #94a3b8;">(' + grupos.length + ' grupos, ' + grupos.reduce((s, [, info]) => s + info.total, 0) + ' incidencias)</span></h3>' +
                    '<i class="fa-solid fa-chevron-down" style="color: #94a3b8; transition: transform 0.3s;" id="icon-' + etq + '"></i>' +
                    '</div>' +
                    '<div id="grupos-' + etq + '" style="display: none; margin-top: 12px;">';

                grupos.forEach(([clave, info]) => {
                    const ids = info.incidencias || [];
                    gruposData.push({ clave, etiqueta: etq, incidencias: ids });
                    const asuntos = info.asuntos || [];
                    html += '<div style="background: rgba(0,0,0,0.2); border-radius: 8px; padding: 12px; margin-bottom: 8px;">' +
                        '<div style="display: flex; justify-content: space-between; align-items: flex-start;">' +
                        '<div style="flex: 1;">' +
                        '<div style="font-size: 0.75rem; color: #94a3b8;">Tipo: ' + (info.tipo || 'General') + '</div>' +
                        '<div style="font-size: 0.75rem; color: #64748b; margin: 4px 0;">' + info.total + ' incidencias: ' + (ids.slice(0, 5).join(', ')) + (ids.length > 5 ? '...' : '') + '</div>' +
                        '<div style="font-size: 0.8rem; color: #e2e8f0;">' +
                        asuntos.slice(0, 3).map(a => '<span style="background: rgba(255,255,255,0.05); padding: 2px 8px; border-radius: 4px; margin-right: 4px;">' + a + '</span>').join('') +
                        '</div>' +
                        '</div>' +
                        '<button class="glass" style="padding: 4px 12px; font-size: 0.75rem; background: ' + colores[etq] + '; color: white; border: none; border-radius: 6px; cursor: pointer; white-space: nowrap;" onclick="aplicarEtiqueta(\'' + clave + '\')">' +
                        '<i class="fa-solid fa-tag"></i> Aplicar' +
                        '</button>' +
                        '</div>' +
                        '</div>';
                });

                html += '</div></div>';
            });

            gruposContainer.innerHTML = html;

            if (gruposData.length > 0) {
                document.getElementById('btnAplicarTodas').style.display = 'inline-block';
            }
        })
        .catch(e => {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-robot"></i> Clasificar con IA';
            status.textContent = 'Error de conexión: ' + e.message;
            status.style.color = '#ef4444';
        });
    }

    function ejecutarSimulacion() {
        const btn = document.getElementById('btnSimular');
        const status = document.getElementById('clasifStatus');
        const resultados = document.getElementById('clasifResultados');
        const gruposContainer = document.getElementById('clasifGrupos');

        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Simulando...';
        status.textContent = 'Preparando incidencias...';
        status.style.color = '#0ea5e9';

        let tickets = [];
        if (typeof globalTickets !== 'undefined' && Array.isArray(globalTickets)) {
            tickets = globalTickets;
        } else {
            status.textContent = 'Esperando datos de incidencias...';
            setTimeout(ejecutarSimulacion, 2000);
            return;
        }
        if (tickets.length === 0) {
            status.textContent = 'No hay incidencias cargadas';
            status.style.color = '#ef4444';
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-flask"></i> Simular';
            return;
        }

        const anio = document.getElementById('clasifAnio')?.value || '2026';
        const mes = document.getElementById('clasifMes')?.value;
        if (mes) {
            const mesPad = String(parseInt(mes)).padStart(2, '0');
            tickets = tickets.filter(t => {
                const d = t.creation || t.created_at || '';
                return d.startsWith(`${anio}-${mesPad}`);
            });
        }
        if (tickets.length === 0) {
            status.textContent = 'No hay incidencias para el período seleccionado';
            status.style.color = '#f59e0b';
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-flask"></i> Simular';
            return;
        }
        status.textContent = 'Simulando clasificación de ' + tickets.length + ' incidencias...';

        fetch('/api/simular', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incidencias: tickets })
        })
        .then(r => r.json())
        .then(data => {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-flask"></i> Simular';

            if (!data.ok) {
                status.textContent = 'Error: ' + (data.error || 'Error desconocido');
                status.style.color = '#ef4444';
                return;
            }

            status.textContent = 'Simulación completada — ' + data.total_grupos + ' grupos analizados';
            status.style.color = '#0ea5e9';
            document.getElementById('clasifModo').textContent = '🔬 Modo simulación — sin aplicar en Frappe';
            resultados.style.display = 'block';
            document.getElementById('btnAplicarTodas').style.display = 'none';

            const conteo = data.conteo || {};
            document.getElementById('conteoEscala').textContent = conteo.ESCALA?.incidencias || 0;
            document.getElementById('conteoEscalo').textContent = conteo.ESCALO?.incidencias || 0;
            document.getElementById('conteoNoEscala').textContent = conteo['NO ESCALA']?.incidencias || 0;

            const clasificaciones = data.clasificaciones || {};
            const etqColors = { 'ESCALA': '#ef4444', 'ESCALO': '#f59e0b', 'NO ESCALA': '#22c55e' };
            const etqIcons = { 'ESCALA': 'fa-circle-exclamation', 'ESCALO': 'fa-arrow-up', 'NO ESCALA': 'fa-check-circle' };

            let html = '';
            const orden = ['ESCALA', 'ESCALO', 'NO ESCALA'];
            orden.forEach(etq => {
                const grupos = Object.entries(clasificaciones).filter(([, info]) => info.etiqueta === etq);
                if (grupos.length === 0) return;
                const c = etqColors[etq];
                html += '<div class="glass" style="margin-bottom: 16px; padding: 16px; border-left: 4px solid ' + c + ';">' +
                    '<div style="display: flex; justify-content: space-between; align-items: center; cursor: pointer;" onclick="toggleGrupo(\'' + etq + '\')">' +
                    '<h3 style="color: ' + c + '; margin: 0;"><i class="fa-solid ' + etqIcons[etq] + '"></i> ' + etq + ' <span style="font-size: 0.8rem; color: #94a3b8;">(' + grupos.length + ' grupos, ' + grupos.reduce((s, [, info]) => s + info.total, 0) + ' incidencias)</span></h3>' +
                    '<i class="fa-solid fa-chevron-down" style="color: #94a3b8; transition: transform 0.3s;" id="icon-' + etq + '"></i>' +
                    '</div>' +
                    '<div id="grupos-' + etq + '" style="display: none; margin-top: 12px;">';

                grupos.forEach(([clave, info]) => {
                    const ids = info.incidencias || [];
                    const asuntos = info.asuntos || [];
                    html += '<div style="background: rgba(0,0,0,0.2); border-radius: 8px; padding: 12px; margin-bottom: 8px;">' +
                        '<div style="display: flex; justify-content: space-between; align-items: flex-start;">' +
                        '<div style="flex: 1;">' +
                        '<div style="font-size: 0.75rem; color: #94a3b8;">Tipo: ' + (info.tipo || 'General') + '</div>' +
                        '<div style="font-size: 0.75rem; color: #64748b; margin: 4px 0;">' + info.total + ' incidencias: ' + (ids.slice(0, 5).join(', ')) + (ids.length > 5 ? '...' : '') + '</div>' +
                        '<div style="font-size: 0.8rem; color: #e2e8f0;">' +
                        asuntos.slice(0, 3).map(a => '<span style="background: rgba(255,255,255,0.05); padding: 2px 8px; border-radius: 4px; margin-right: 4px;">' + a + '</span>').join('') +
                        '</div>' +
                        '<div style="margin-top: 6px; padding: 6px 10px; background: rgba(255,255,255,0.03); border-radius: 6px; border-left: 3px solid ' + c + ';">' +
                        '<span style="font-size: 0.75rem; color: #94a3b8;"><i class="fa-solid fa-quote-left"></i> ' + (info.motivo || 'Análisis basado en frecuencia y estado de las incidencias similares.') + '</span>' +
                        '</div>' +
                        '</div>' +
                        '</div>' +
                        '</div>';
                });

                html += '</div></div>';
            });

            gruposContainer.innerHTML = html;
        })
        .catch(e => {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-flask"></i> Simular';
            status.textContent = 'Error de conexión: ' + e.message;
            status.style.color = '#ef4444';
        });
    }

    function volverAIncidencias() {
        document.getElementById('clasifResultados').style.display = 'none';
        document.getElementById('clasifStatus').textContent = '';
        document.getElementById('btnAplicarTodas').style.display = 'none';
        document.getElementById('clasifModo').textContent = '';
    }

    window.toggleGrupo = function(etq) {
        const container = document.getElementById('grupos-' + etq);
        const icon = document.getElementById('icon-' + etq);
        if (!container) return;
        const isVisible = container.style.display !== 'none';
        container.style.display = isVisible ? 'none' : 'block';
        if (icon) icon.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
    };

    window.aplicarEtiqueta = function(clave) {
        const info = clasificaciones[clave];
        if (!info) return;
        const ids = info.incidencias || [];

        fetch('/api/clasificar/aplicar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incidencias: ids, etiqueta: info.etiqueta })
        })
        .then(r => r.json())
        .then(data => {
            if (data.ok) {
                mostrarNotificacion('Etiqueta ' + info.etiqueta + ' aplicada a ' + data.aplicadas + ' incidencias', '#22c55e');
            } else {
                mostrarNotificacion('Error: ' + (data.error || 'Error desconocido'), '#ef4444');
            }
        })
        .catch(e => {
            mostrarNotificacion('Error de conexión', '#ef4444');
        });
    };

    function aplicarTodasEtiquetas() {
        fetch('/api/clasificar/aplicar-todas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ grupos: gruposData })
        })
        .then(r => r.json())
        .then(data => {
            if (data.ok) {
                mostrarNotificacion('Etiquetas aplicadas a ' + data.total_aplicadas + ' incidencias en total', '#22c55e');
            } else {
                mostrarNotificacion('Error: ' + (data.error || 'Error desconocido'), '#ef4444');
            }
        })
        .catch(e => {
            mostrarNotificacion('Error de conexión', '#ef4444');
        });
    }

    function mostrarNotificacion(mensaje, color) {
        const container = document.getElementById('notification-container') || (function() {
            const c = document.createElement('div');
            c.id = 'notification-container';
            c.style.cssText = 'position:fixed;top:20px;right:20px;z-index:10000;display:flex;flex-direction:column;gap:15px;pointer-events:none;';
            document.body.appendChild(c);
            return c;
        })();

        const notif = document.createElement('div');
        notif.style.cssText = 'background:' + color + ';color:white;padding:12px 20px;border-radius:10px;font-size:0.9rem;box-shadow:0 8px 32px rgba(0,0,0,0.3);pointer-events:auto;animation:slideIn 0.3s ease;max-width:400px;';
        notif.textContent = mensaje;
        container.appendChild(notif);
        setTimeout(() => {
            notif.style.opacity = '0';
            notif.style.transition = 'opacity 0.5s';
            setTimeout(() => notif.remove(), 500);
        }, 4000);
    }

    window.initClasificacionIA = initClasificacionIA;
})();

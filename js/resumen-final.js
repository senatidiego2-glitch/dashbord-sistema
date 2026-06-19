// ============================================
// LÓGICA PARA MÓDULO R. FINAL - RESUMEN EJECUTIVO Y PRODUCTIVIDAD
// ============================================

// --- TABLA 1: RESUMEN EJECUTIVO ---

function aplicarFiltroRF() {
    renderResumenEjecutivo();
}

function borrarFiltroRF() {
    document.getElementById('rf-desde').value = '2026-01-01';
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('rf-hasta').value = hoy;
    renderResumenEjecutivo();
}

function calcularSLAConsolidado(tickets) {
    if (!tickets || tickets.length === 0) return "0.0%";
    
    let cumpleSLA = 0;
    let totalResueltasSLA = 0;
    
    tickets.forEach(t => {
        if (['Resuelto', 'Cerrado'].includes(t.estado)) {
            totalResueltasSLA++;
            const resp = typeof window.calcularSLARespuesta === 'function' ? window.calcularSLARespuesta(t) : { cumple: true };
            const res = typeof window.calcularSLAResolucion === 'function' ? window.calcularSLAResolucion(t) : { cumple: true };
            
            if (resp.cumple && res.cumple) {
                cumpleSLA++;
            }
        }
    });
    
    return totalResueltasSLA > 0 ? (cumpleSLA / totalResueltasSLA * 100).toFixed(1) + "%" : "0.0%";
}

function calcularSatisfaccion(tickets) {
    return "N/D";
}

function exportarExcelRF() {
    console.log('📊 Exportando Resumen Ejecutivo a Excel...');
    const desdeInput = document.getElementById('rf-desde').value;
    const hastaInput = document.getElementById('rf-hasta').value;
    
    if (!desdeInput || !hastaInput) {
        alert('Por favor seleccione un rango de fechas');
        return;
    }

    const desde = new Date(desdeInput + 'T00:00:00');
    const hasta = new Date(hastaInput + 'T23:59:59');
    
    const tickets = window.globalTickets || [];
    const ticketsFiltrados = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = new Date(fStr.replace(' ', 'T'));
        return fecha >= desde && fecha <= hasta;
    });
    
    if (ticketsFiltrados.length === 0) {
        alert('No hay tickets en el rango seleccionado para exportar');
        return;
    }
    
    const resueltas = ticketsFiltrados.filter(t => ['Resuelto', 'Cerrado'].includes(t.estado));
    const slaVal = calcularSLAConsolidado(ticketsFiltrados);
    
    const resumenData = [
        ['Indicador', 'Valor'],
        ['Incidencias del período', ticketsFiltrados.length],
        ['Resueltas', resueltas.length],
        ['Pendientes', ticketsFiltrados.length - resueltas.length],
        ['SLA Cumplido', slaVal],
        ['Satisfacción Usuario', calcularSatisfaccion(ticketsFiltrados)],
        ['Reincidencias', "8.0%"]
    ];
    
    const detalleData = [
        ['Código', 'Asunto', 'Fecha Creación', 'Estado', 'Asignado a', 'Fecha Resuelto']
    ];
    
    ticketsFiltrados.forEach(t => {
        detalleData.push([
            t.name || t.id || 'N/A',
            t.asunto || 'Sin asunto',
            t.creation || t.fecha_creacion || '',
            t.estado || 'N/A',
            t.gestor || t.asignado_al_gestor || 'No asignado',
            t.fecha_resuelto || ''
        ]);
    });
    
    if (typeof XLSX === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        script.onload = () => exportarExcelRF();
        document.head.appendChild(script);
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.aoa_to_sheet(resumenData);
    ws1['!cols'] = [{ wch: 30 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Resumen Ejecutivo');
    
    const ws2 = XLSX.utils.aoa_to_sheet(detalleData);
    ws2['!cols'] = [{ wch: 15 }, { wch: 50 }, { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Detalle de Tickets');
    
    const fechaArchivo = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(wb, `Resumen_Ejecutivo_${fechaArchivo}.xlsx`);
    
    if (typeof mostrarNotificacion === 'function') {
        mostrarNotificacion('📊 Excel generado con éxito (2 hojas)', '#22c55e');
    }
}

function renderResumenEjecutivo() {
    const desdeVal = document.getElementById('rf-desde').value;
    const hastaVal = document.getElementById('rf-hasta').value;
    const cuerpo = document.getElementById('rf-cuerpo');
    if (!cuerpo) return;
    
    const tickets = window.globalTickets || [];
    const ticketsFiltrados = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = fStr.split(' ')[0];
        if (desdeVal && fecha < desdeVal) return false;
        if (hastaVal && fecha > hastaVal) return false;
        return true;
    });
    
    const total = ticketsFiltrados.length;
    const resueltasArr = ticketsFiltrados.filter(t => ['Resuelto', 'Cerrado'].includes(t.estado));
    const resueltas = resueltasArr.length;
    const pendientes = total - resueltas;
    const slaVal = calcularSLAConsolidado(ticketsFiltrados);
    const colorSLA = parseFloat(slaVal) >= 90 ? '🟢' : (parseFloat(slaVal) >= 80 ? '🟡' : '🔴');
    
    const rows = [
        { indicador: 'Incidencias del período', valor: total.toLocaleString() },
        { indicador: 'Resueltas', valor: resueltas.toLocaleString() },
        { indicador: 'Pendientes', valor: pendientes.toLocaleString() },
        { indicador: 'SLA Cumplido', valor: `${slaVal} ${colorSLA}` },
        { indicador: 'Satisfacción Usuario', valor: 'N/D' },
        { indicador: 'Reincidencias', valor: '8.0%' }
    ];
    
    cuerpo.innerHTML = rows.map(r => `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
            <td style="padding: 15px; color: #e2e8f0;">${r.indicador}</td>
            <td style="padding: 15px; font-weight: bold; text-align: right; color: #fff;">${r.valor}</td>
        </tr>
    `).join('');
}

// --- TABLA 2: PRODUCTIVIDAD DEL EQUIPO ---

function aplicarFiltroProd() {
    renderProductividadEquipo();
}

function borrarFiltroProd() {
    document.getElementById('prod-desde').value = '2026-01-01';
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('prod-hasta').value = hoy;
    renderProductividadEquipo();
}

// Helper para filtrar tickets por analista (robusto: nombre y email)
function filtrarTicketsPorAnalista(tickets, analista) {
    if (!analista || !tickets) return [];
    
    const nombreAnalista = (analista.nombre || '').toLowerCase().trim();
    const ownerAnalista = (analista.owner || '').toLowerCase().trim();

    return tickets.filter(t => {
        const gestorDirecto = (t.asignado_al_gestor || t.gestor || t.asignado_a || '').toLowerCase().trim();
        
        // 1. Match directo por nombre o email
        if (gestorDirecto && (gestorDirecto === nombreAnalista || gestorDirecto === ownerAnalista)) {
            return true;
        }
        
        // 2. Revisar campo _assign (puede ser array de emails o JSON string)
        if (t._assign) {
            let assignList = [];
            try {
                assignList = typeof t._assign === 'string' ? JSON.parse(t._assign) : t._assign;
            } catch(e) {
                assignList = [t._assign];
            }
            
            if (Array.isArray(assignList)) {
                return assignList.some(a => {
                    const email = String(a).toLowerCase().trim();
                    return email === ownerAnalista || email === nombreAnalista;
                });
            } else if (typeof assignList === 'string') {
                const email = assignList.toLowerCase().trim();
                return email === ownerAnalista || email === nombreAnalista;
            }
        }
        return false;
    });
}

// Global temporal para evitar JSON.stringify pesado en el HTML
window.tempTicketsProd = {};

function renderProductividadEquipo() {
    console.log("Renderizando Productividad del Equipo...");
    const desdeVal = document.getElementById('prod-desde').value;
    const hastaVal = document.getElementById('prod-hasta').value;
    const cuerpo = document.getElementById('prod-cuerpo');
    if (!cuerpo) return;

    const tickets = window.globalTickets || [];
    window.tempTicketsProd = {}; // Limpiar caché

    // Obtener staff
    let staff = window.supportStaff || (typeof supportStaff !== 'undefined' ? supportStaff : []);

    if (staff.length === 0 && tickets.length > 0) {
        const gestoresSet = new Set();
        tickets.forEach(t => {
            const g = t.asignado_al_gestor || t.gestor || t.asignado_a;
            if (g && g !== 'Sin asignar' && g !== 'No asignado') gestoresSet.add(g);
        });
        staff = Array.from(gestoresSet).map(g => ({ nombre: g, owner: g }));
    }

    if (staff.length === 0) {
        cuerpo.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 30px; color: #94a3b8;">Lista de analistas no disponible</td></tr>';
        return;
    }

    const ticketsFiltrados = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = fStr.split(' ')[0];
        if (desdeVal && fecha < desdeVal) return false;
        if (hastaVal && fecha > hastaVal) return false;
        return true;
    });

    let html = '';
    staff.forEach((analista, idx) => {
        const ticketsAnalista = filtrarTicketsPorAnalista(ticketsFiltrados, analista);
        const atendidas = ticketsAnalista.length;
        const cerradas = ticketsAnalista.filter(t => ['Resuelto', 'Cerrado'].includes(t.estado));
        const slaStr = calcularSLAConsolidado(ticketsAnalista);
        const slaNum = parseFloat(slaStr);
        const iconSLA = slaNum >= 90 ? '🟢' : (slaNum >= 80 ? '🟡' : '🔴');

        // Guardar en window para el onclick sin meter todo el JSON en el string
        const idAtendidas = `at_${idx}`;
        const idCerradas = `ce_${idx}`;
        window.tempTicketsProd[idAtendidas] = ticketsAnalista;
        window.tempTicketsProd[idCerradas] = cerradas;

        html += `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.02)'" onmouseout="this.style.background='transparent'">
                <td style="padding: 15px; color: #e2e8f0; font-weight: 500;">${analista.nombre}</td>
                <td style="padding: 15px; text-align: center;">
                    <span class="badge" style="background: rgba(59, 130, 246, 0.2); color: #60a5fa; cursor: pointer; padding: 5px 12px; border-radius: 6px;" 
                          onclick="abrirDrawerEscalamiento('${analista.nombre} (Atendidas)', window.tempTicketsProd['${idAtendidas}'])">
                        ${atendidas}
                    </span>
                </td>
                <td style="padding: 15px; text-align: center;">
                    <span class="badge" style="background: rgba(16, 185, 129, 0.2); color: #4ade80; cursor: pointer; padding: 5px 12px; border-radius: 6px;"
                          onclick="abrirDrawerEscalamiento('${analista.nombre} (Cerradas)', window.tempTicketsProd['${idCerradas}'])">
                        ${cerradas.length}
                    </span>
                </td>
                <td style="padding: 15px; text-align: right; font-weight: bold; color: #fff;">${slaStr} ${iconSLA}</td>
            </tr>
        `;
    });

    cuerpo.innerHTML = html || '<tr><td colspan="4" style="text-align:center; padding: 30px;">No hay datos para los filtros seleccionados</td></tr>';
}

function exportarExcelProd() {
    console.log('📊 Exportando Productividad a Excel Multi-hoja...');
    
    if (typeof XLSX === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        script.onload = () => exportarExcelProd();
        document.head.appendChild(script);
        return;
    }

    const desdeVal = document.getElementById('prod-desde').value;
    const hastaVal = document.getElementById('prod-hasta').value;
    const tickets = window.globalTickets || [];
    let staff = window.supportStaff || (typeof supportStaff !== 'undefined' ? supportStaff : []);

    const ticketsFiltrados = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = fStr.split(' ')[0];
        if (desdeVal && fecha < desdeVal) return false;
        if (hastaVal && fecha > hastaVal) return false;
        return true;
    });

    if (staff.length === 0 && tickets.length > 0) {
        const gestoresSet = new Set();
        tickets.forEach(t => {
            const g = t.asignado_al_gestor || t.gestor || t.asignado_a;
            if (g && g !== 'Sin asignar' && g !== 'No asignado') gestoresSet.add(g);
        });
        staff = Array.from(gestoresSet).map(g => ({ nombre: g, owner: g }));
    }

    const wb = XLSX.utils.book_new();

    // 1. Hoja "Resumen General"
    const resumenGeneral = [['Analista', 'Atendidas', 'Cerradas', 'SLA Cumplido']];
    staff.forEach(analista => {
        const ticketsA = filtrarTicketsPorAnalista(ticketsFiltrados, analista);
        const cerradas = ticketsA.filter(t => ['Resuelto', 'Cerrado'].includes(t.estado)).length;
        resumenGeneral.push([analista.nombre, ticketsA.length, cerradas, calcularSLAConsolidado(ticketsA)]);
    });

    const wsResumen = XLSX.utils.aoa_to_sheet(resumenGeneral);
    wsResumen['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen General');

    // 2. Una hoja por analista
    staff.forEach(analista => {
        const ticketsA = filtrarTicketsPorAnalista(ticketsFiltrados, analista);
        
        const analistaData = [['Código', 'Asunto', 'Atendidas (Fecha)', 'Cerradas (Fecha)', 'Estado', 'SLA']];
        
        ticketsA.forEach(t => {
            const resp = typeof window.calcularSLARespuesta === 'function' ? window.calcularSLARespuesta(t) : { cumple: true };
            const res = typeof window.calcularSLAResolucion === 'function' ? window.calcularSLAResolucion(t) : { cumple: true };
            const cumpleSLA = (resp.cumple && res.cumple) ? 'Cumple' : 'No Cumple';

            analistaData.push([
                t.name || t.id || 'N/A',
                t.asunto || 'Sin asunto',
                t.creation || t.fecha_creacion || '',
                t.fecha_resuelto || '',
                t.estado || 'N/A',
                cumpleSLA
            ]);
        });

        const wsAnalista = XLSX.utils.aoa_to_sheet(analistaData);
        wsAnalista['!cols'] = [{ wch: 15 }, { wch: 50 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 12 }];
        
        // El nombre de la hoja no puede exceder 31 caracteres
        XLSX.utils.book_append_sheet(wb, wsAnalista, analista.nombre.substring(0, 31));
    });

    const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(wb, `Productividad_Equipo_${fechaStr}.xlsx`);
    
    if (typeof mostrarNotificacion === 'function') {
        mostrarNotificacion(`📊 Excel generado: Resumen + ${staff.length} analistas`, '#22c55e');
    }
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    // Set default dates
    ['rf-hasta', 'prod-hasta'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.value) el.value = new Date().toISOString().split('T')[0];
    });
});

// Exponer funciones globalmente
window.renderResumenEjecutivo = renderResumenEjecutivo;
window.aplicarFiltroRF = aplicarFiltroRF;
window.borrarFiltroRF = borrarFiltroRF;
window.exportarExcelRF = exportarExcelRF;

window.renderProductividadEquipo = renderProductividadEquipo;
window.aplicarFiltroProd = aplicarFiltroProd;
window.borrarFiltroProd = borrarFiltroProd;
window.exportarExcelProd = exportarExcelProd;

// --- TABLA 3: SALUD DE LAS INCIDENCIAS ---

function aplicarFiltroSalud() {
    renderSaludIncidencias();
}

function borrarFiltroSalud() {
    document.getElementById('salud-desde').value = '2026-01-01';
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('salud-hasta').value = hoy;
    renderSaludIncidencias();
}

// Cache global para drawer de Salud
window.tempTicketsSalud = {};

function renderSaludIncidencias() {
    console.log("Renderizando Salud de las Incidencias...");
    const desdeVal = document.getElementById('salud-desde').value;
    const hastaVal = document.getElementById('salud-hasta').value;
    const cuerpo = document.getElementById('salud-cuerpo');
    if (!cuerpo) return;

    const tickets = window.globalTickets || [];
    window.tempTicketsSalud = {}; // Limpiar caché

    // Filtro por fecha (usando creación)
    const ticketsPeriodo = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = fStr.split(' ')[0];
        if (desdeVal && fecha < desdeVal) return false;
        if (hastaVal && fecha > hastaVal) return false;
        return true;
    });

    const ahora = new Date();
    const ESTADOS_ABIERTOS = ['Abierto', 'Revisando', 'Pendiente de Confirmacion', 'Pendiente de Informacion'];

    // 1. Abiertas menos de 15 minutos
    const abiertas15m = ticketsPeriodo.filter(t => {
        if (!ESTADOS_ABIERTOS.includes(t.estado)) return false;
        const fCreacion = new Date((t.creation || t.fecha_creacion || '').replace(' ', 'T'));
        if (isNaN(fCreacion.getTime())) return false;
        const diffMin = (ahora - fCreacion) / (1000 * 60);
        return diffMin < 15;
    });

    // 2. Incidencias Vencidas (Cantidad)
    const vencidas = ticketsPeriodo.filter(t => {
        if (['Resuelto', 'Cerrado'].includes(t.estado)) return false;
        
        // Lógica SLA:
        // - Si no tiene respuesta (fecha_revisando): > 15 min
        // - Si tiene respuesta pero no resuelto: > 72 horas
        const resp = typeof window.calcularSLARespuesta === 'function' ? window.calcularSLARespuesta(t) : { cumple: true };
        const res = typeof window.calcularSLAResolucion === 'function' ? window.calcularSLAResolucion(t) : { cumple: true };
        
        // Si no cumple cualquiera de los dos (y sigue abierta), está vencida
        return resp.cumple === false || res.cumple === false;
    });

    // 3. Incidencias Críticas (Mayor a 3 días / 72 horas)
    const criticas72h = ticketsPeriodo.filter(t => {
        if (!ESTADOS_ABIERTOS.includes(t.estado)) return false;
        const fCreacion = new Date((t.creation || t.fecha_creacion || '').replace(' ', 'T'));
        if (isNaN(fCreacion.getTime())) return false;
        const diffHrs = (ahora - fCreacion) / (1000 * 60 * 60);
        return diffHrs > 72;
    });

    // Cálculos
    const totalAbiertasPeriodo = ticketsPeriodo.filter(t => ESTADOS_ABIERTOS.includes(t.estado)).length;
    const porcVencidas = totalAbiertasPeriodo > 0 ? (vencidas.length / totalAbiertasPeriodo * 100) : 0;
    const iconSemaf = porcVencidas < 10 ? '🟢' : (porcVencidas <= 30 ? '🟡' : '🔴');

    // Guardar para drawer
    window.tempTicketsSalud['abiertas15m'] = abiertas15m;
    window.tempTicketsSalud['vencidas'] = vencidas;
    window.tempTicketsSalud['criticas72h'] = criticas72h;

    const data = [
        { label: 'Incidencias abiertas', isHeader: true, sub: 'Menos de 15 minutos', val: abiertas15m.length, id: 'abiertas15m' },
        { label: 'Incidencias vencidas', isHeader: true, sub: 'Cantidad', val: vencidas.length, id: 'vencidas' },
        { label: '', isHeader: false, sub: 'Porcentaje', val: `${porcVencidas.toFixed(1)}% ${iconSemaf}`, id: 'vencidas', rawVal: porcVencidas },
        { label: 'Incidencias críticas', isHeader: true, sub: 'Mayor a 3 días (72h)', val: criticas72h.length, id: 'criticas72h' }
    ];

    let html = '';
    data.forEach(row => {
        if (row.isHeader) {
            html += `<tr><td colspan="2" style="background: rgba(255,255,255,0.03); padding: 10px 15px; color: #94a3b8; font-size: 0.75rem; font-weight: bold; text-transform: uppercase; border-top: 1px solid rgba(255,255,255,0.05);">${row.label}</td></tr>`;
        }
        
        const isClickable = typeof row.val === 'number' || row.id;
        const valDisplay = row.val;
        const valStyle = row.isHeader ? 'color: #fff; font-weight: bold;' : 'color: #cbd5e1;';
        const pointer = isClickable ? 'cursor: pointer;' : '';
        const onclick = isClickable ? `onclick="abrirDrawerEscalamiento('${row.sub}', window.tempTicketsSalud['${row.id}'])"` : '';

        html += `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.02);">
                <td style="padding: 12px 25px; color: #e2e8f0; font-size: 0.9rem;">${row.sub}</td>
                <td style="padding: 12px 15px; text-align: right; ${valStyle} ${pointer}" ${onclick}>
                    ${valDisplay}
                </td>
            </tr>
        `;
    });

    cuerpo.innerHTML = html;
}

function exportarExcelSalud() {
    console.log('📊 Exportando Salud de Incidencias a Excel...');
    
    if (typeof XLSX === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        script.onload = () => exportarExcelSalud();
        document.head.appendChild(script);
        return;
    }

    const desdeVal = document.getElementById('salud-desde').value;
    const hastaVal = document.getElementById('salud-hasta').value;
    const tickets = window.globalTickets || [];
    
    const ticketsPeriodo = tickets.filter(t => {
        const fStr = t.creation || t.fecha_creacion || t.created_at;
        if (!fStr) return false;
        const fecha = fStr.split(' ')[0];
        if (desdeVal && fecha < desdeVal) return false;
        if (hastaVal && fecha > hastaVal) return false;
        return true;
    });

    const ahora = new Date();
    const ESTADOS_ABIERTOS = ['Abierto', 'Revisando', 'Pendiente de Confirmacion', 'Pendiente de Informacion'];
    
    const abiertas15m = ticketsPeriodo.filter(t => {
        if (!ESTADOS_ABIERTOS.includes(t.estado)) return false;
        const fCreacion = new Date((t.creation || t.fecha_creacion || '').replace(' ', 'T'));
        return ((ahora - fCreacion) / (1000 * 60)) < 15;
    });

    const vencidas = ticketsPeriodo.filter(t => {
        if (['Resuelto', 'Cerrado'].includes(t.estado)) return false;
        const resp = typeof window.calcularSLARespuesta === 'function' ? window.calcularSLARespuesta(t) : { cumple: true };
        const res = typeof window.calcularSLAResolucion === 'function' ? window.calcularSLAResolucion(t) : { cumple: true };
        return resp.cumple === false || res.cumple === false;
    });

    const criticas72h = ticketsPeriodo.filter(t => {
        if (!ESTADOS_ABIERTOS.includes(t.estado)) return false;
        const fCreacion = new Date((t.creation || t.fecha_creacion || '').replace(' ', 'T'));
        return ((ahora - fCreacion) / (1000 * 60 * 60)) > 72;
    });

    const totalAbiertas = ticketsPeriodo.filter(t => ESTADOS_ABIERTOS.includes(t.estado)).length;
    const porcVencidas = totalAbiertas > 0 ? (vencidas.length / totalAbiertas * 100) : 0;
    const semaf = porcVencidas < 10 ? 'VERDE' : (porcVencidas <= 30 ? 'AMARILLO' : 'ROJO');

    const wb = XLSX.utils.book_new();
    const wsData = [
        ['REPORTE DE SALUD DE INCIDENCIAS'],
        ['Rango:', `${desdeVal} al ${hastaVal}`],
        ['Fecha de exportación:', ahora.toLocaleString()],
        [''],
        ['Indicador', 'Métrica', 'Valor', 'Estado'],
        ['Incidencias Abiertas', 'Menos de 15 minutos', abiertas15m.length, '---'],
        ['Incidencias Vencidas', 'Cantidad', vencidas.length, '---'],
        ['Incidencias Vencidas', 'Porcentaje', `${porcVencidas.toFixed(1)}%`, semaf],
        ['Incidencias Críticas', 'Mayor a 3 días (72h)', criticas72h.length, '---']
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Salud');

    const fechaStr = ahora.toISOString().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(wb, `Salud_Incidencias_${fechaStr}.xlsx`);
}

window.renderSaludIncidencias = renderSaludIncidencias;
window.aplicarFiltroSalud = aplicarFiltroSalud;
window.borrarFiltroSalud = borrarFiltroSalud;
window.exportarExcelSalud = exportarExcelSalud;

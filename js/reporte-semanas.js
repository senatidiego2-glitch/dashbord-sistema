// ============================================
// LISTA DE GESTORES VÁLIDOS (SOLO PARA TABLA 3)
// ============================================
const GESTORES_VALIDOS = [
    "carlosp@overskull.pe",
    "jairca@overskull.pe",
    "gheraldyaf@overskull.pe",
    "juant@overskull.pe",
    "davidcanales@larael.com",
    "stephaniar@overskull.pe",
    "marilynmq@overskull.pe"
];

// Función para normalizar email (minúsculas, sin espacios)
function normalizarEmail(email) {
    if (!email) return '';
    return email.toString().trim().toLowerCase();
}

// Función para verificar si un gestor está en la lista válida
function esGestorValido(gestor) {
    if (!gestor) return false;
    const gestorNormalizado = normalizarEmail(gestor);
    
    // Comparación exacta con la lista
    const esValido = GESTORES_VALIDOS.includes(gestorNormalizado);
    
    if (!esValido) {
        console.log(`❌ Gestor NO válido para TABLA 3: "${gestor}" (normalizado: "${gestorNormalizado}")`);
    } else {
        console.log(`✅ Gestor VÁLIDO para TABLA 3: "${gestor}"`);
    }
    
    return esValido;
}

// Función para obtener el gestor asignado del ticket (MEJORADA para detectar todos los formatos)
function obtenerGestor(ticket) {
    if (!ticket) return null;
    
    // 1. Verificar campo gestor directo
    if (ticket.gestor && ticket.gestor.toString().trim()) {
        const gestorTrim = ticket.gestor.toString().trim();
        if (gestorTrim.toLowerCase() === 'sin asignar' || gestorTrim === '') {
            return null;
        }
        console.log(`📌 Gestor encontrado en campo "gestor": ${gestorTrim}`);
        return gestorTrim;
    }
    
    // 2. Verificar campo _assign (puede ser string JSON o array)
    if (ticket._assign) {
        // Si es array
        if (Array.isArray(ticket._assign) && ticket._assign.length > 0) {
            const gestor = ticket._assign[0];
            if (gestor && gestor.toString().trim()) {
                const gestorTrim = gestor.toString().trim();
                if (gestorTrim.toLowerCase() !== 'sin asignar') {
                    console.log(`📌 Gestor encontrado en _assign (array): ${gestorTrim}`);
                    return gestorTrim;
                }
            }
        }
        // Si es string
        if (typeof ticket._assign === 'string') {
            const assignStr = ticket._assign.trim();
            
            // Intentar parsear como JSON
            if (assignStr.startsWith('[')) {
                try {
                    const parsed = JSON.parse(assignStr);
                    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]) {
                        const gestorTrim = parsed[0].toString().trim();
                        if (gestorTrim.toLowerCase() !== 'sin asignar') {
                            console.log(`📌 Gestor encontrado en _assign (JSON): ${gestorTrim}`);
                            return gestorTrim;
                        }
                    }
                } catch(e) {
                    // No es JSON válido
                }
            }
            
            // Si es un email directo (sin comillas, sin corchetes)
            if (assignStr.includes('@') && !assignStr.includes('[') && !assignStr.includes('"')) {
                const gestorTrim = assignStr;
                console.log(`📌 Gestor encontrado en _assign (email directo): ${gestorTrim}`);
                return gestorTrim;
            }
            
            // Extraer email del string JSON (ej: ["usuario@email.com"])
            const emailMatch = assignStr.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            if (emailMatch) {
                const gestorTrim = emailMatch[0];
                console.log(`📌 Gestor encontrado en _assign (regex): ${gestorTrim}`);
                return gestorTrim;
            }
        }
    }
    
    console.log(`❌ No se encontró gestor para ticket: ${ticket.name}`);
    return null;
}

// Función para saber si tiene tarea asignada (codigo_tarea NO está vacío)
function tieneTareaAsignada(ticket) {
    const codigoTarea = (ticket.codigo_tarea || '').toString().trim();
    return codigoTarea !== '';
}

// Función para obtener el código de tarea
function obtenerCodigoTarea(ticket) {
    return (ticket.codigo_tarea || '').toString().trim() || '—';
}

// Función para obtener fecha de creación formateada
function obtenerFechaCreacion(ticket) {
    const fechaStr = ticket.creation || ticket.created_at || '';
    if (!fechaStr) return '—';
    
    const partes = fechaStr.split(' ');
    const fecha = partes[0] ? partes[0].split('-') : null;
    const hora = partes[1] ? partes[1].substring(0, 5) : '';
    
    if (fecha && fecha.length === 3) {
        return `${fecha[2]}/${fecha[1]}/${fecha[0]} ${hora}`;
    }
    return fechaStr;
}

// Función para calcular antigüedad del ticket
function obtenerAntiguedad(ticket) {
    const fechaStr = ticket.creation || ticket.created_at || '';
    if (!fechaStr) return '—';
    
    const fechaTicket = new Date(fechaStr.split(' ')[0]);
    if (isNaN(fechaTicket.getTime())) return '—';
    
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    const diffTime = hoy - fechaTicket;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return '1 día';
    if (diffDays <= 3) return `${diffDays} días`;
    return `${diffDays} días`;
}

// Función para filtrar tickets por fecha (desde 01/01/2026 hasta fecha seleccionada)
function filtrarTicketsPorFecha(tickets, fechaInicio, fechaFin) {
    if (!tickets || !Array.isArray(tickets)) return [];
    
    let inicio = new Date("2026-01-01T00:00:00");
    if (fechaInicio) {
        const fechaInicioUser = new Date(fechaInicio);
        if (fechaInicioUser > inicio) {
            inicio = fechaInicioUser;
        }
    }
    inicio.setHours(0, 0, 0, 0);
    
    let fin = null;
    if (fechaFin) {
        fin = new Date(fechaFin);
        fin.setHours(23, 59, 59, 999);
    }
    
    return tickets.filter(t => {
        const fechaStr = t.creation || t.created_at || '';
        if (!fechaStr) return false;
        
        const fechaTicket = new Date(fechaStr.split(' ')[0]);
        if (isNaN(fechaTicket.getTime())) return false;
        
        if (fechaTicket < inicio) return false;
        if (fin && fechaTicket > fin) return false;
        
        return true;
    });
}

// Función para aplicar filtro de tipo (semanal/mensual/personalizado)
function aplicarFiltroTipo(tipo, fechaInicioPersonalizada, fechaFinPersonalizada) {
    const hoy = new Date();
    hoy.setHours(23, 59, 59, 999);
    
    const fechaMinimaBase = new Date("2026-01-01T00:00:00");
    fechaMinimaBase.setHours(0, 0, 0, 0);
    
    let inicio = null;
    let fin = null;
    
    if (tipo === 'semanal') {
        inicio = new Date(hoy);
        inicio.setDate(hoy.getDate() - 7);
        inicio.setHours(0, 0, 0, 0);
        if (inicio < fechaMinimaBase) inicio = new Date(fechaMinimaBase);
        fin = new Date(hoy);
        fin.setHours(23, 59, 59, 999);
    } else if (tipo === 'mensual') {
        inicio = new Date(hoy);
        inicio.setDate(hoy.getDate() - 30);
        inicio.setHours(0, 0, 0, 0);
        if (inicio < fechaMinimaBase) inicio = new Date(fechaMinimaBase);
        fin = new Date(hoy);
        fin.setHours(23, 59, 59, 999);
    } else if (tipo === 'personalizado') {
        inicio = fechaInicioPersonalizada ? new Date(fechaInicioPersonalizada) : new Date(fechaMinimaBase);
        if (inicio) inicio.setHours(0, 0, 0, 0);
        if (inicio < fechaMinimaBase) inicio = new Date(fechaMinimaBase);
        fin = fechaFinPersonalizada ? new Date(fechaFinPersonalizada) : new Date(hoy);
        if (fin) fin.setHours(23, 59, 59, 999);
    }
    
    return { inicio, fin };
}

// Escape HTML
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ============================================
// FUNCIÓN PRINCIPAL PARA RENDERIZAR EL REPORTE
// ============================================

function renderizarReporteSemanas() {
    if (!window.globalTickets || !Array.isArray(window.globalTickets)) {
        console.warn('No hay tickets para mostrar');
        return;
    }
    
    // Obtener valores de filtros
    const tipoFiltro = document.getElementById('reporteTipoFiltro')?.value || 'semanal';
    const fechaInicioUser = document.getElementById('reporteFechaInicio')?.value;
    const fechaFinUser = document.getElementById('reporteFechaFin')?.value;
    
    // Aplicar filtro de fecha según tipo
    const { inicio, fin } = aplicarFiltroTipo(tipoFiltro, fechaInicioUser, fechaFinUser);
    
    // Formatear fechas para mostrar
    const fechaInicioStr = inicio ? inicio.toISOString().split('T')[0] : '01/01/2026';
    const fechaFinStr = fin ? fin.toISOString().split('T')[0] : 'hoy';
    
    console.log(`📅 Reporte: ${tipoFiltro} | Desde: ${fechaInicioStr} | Hasta: ${fechaFinStr}`);
    
    // Filtrar tickets por fecha
    let ticketsFiltrados = [...window.globalTickets];
    
    if (inicio) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fechaStr = t.creation || t.created_at || '';
            if (!fechaStr) return false;
            
            // Parseo seguro: YYYY-MM-DD
            const [y, m, d] = fechaStr.split(' ')[0].split('-');
            const fechaTicket = new Date(y, m - 1, d);
            fechaTicket.setHours(0, 0, 0, 0);
            
            return fechaTicket.getTime() >= inicio.getTime();
        });
    }
    
    if (fin) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fechaStr = t.creation || t.created_at || '';
            if (!fechaStr) return false;
            
            const [y, m, d] = fechaStr.split(' ')[0].split('-');
            const fechaTicket = new Date(y, m - 1, d);
            fechaTicket.setHours(0, 0, 0, 0);
            
            return fechaTicket.getTime() <= fin.getTime();
        });
    }
    
    console.log(`📊 Total tickets filtrados: ${ticketsFiltrados.length}`);
    
    // ============================================
    // 🔥 NUEVO: CALCULAR TOTALES PARA LOS KPIs
    // ============================================
    
    // Total de tickets filtrados
    const totalTickets = ticketsFiltrados.length;
    
    // Tickets ESCALADOS (tienen gestor asignado y están en Revisando o Pendiente)
    const ticketsEscalados = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const tieneGestor = gestor && gestor !== '';
        const estadoEscalado = ['Revisando', 'Pendiente de Confirmacion', 'Pendiente de Informacion'].includes(t.estado);
        return tieneGestor && estadoEscalado;
    });
    
    // Tickets CONSULTAS (no tienen gestor y están en estado Revisando)
    const ticketsConsultas = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const noTieneGestor = !gestor || gestor === '';
        return noTieneGestor && t.estado === 'Revisando';
    });
    
    // Tickets NO ESCALADOS (tienen gestor pero están Resuelto/Cerrado)
    const ticketsNoEscalados = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const tieneGestor = gestor && gestor !== '';
        const estadoResuelto = ['Resuelto', 'Cerrado'].includes(t.estado);
        return tieneGestor && estadoResuelto;
    });
    
    // Actualizar los KPIs en el HTML
    const totalTicketsElem = document.getElementById('totalTicketsFiltrados');
    const totalEscaladosElem = document.getElementById('totalEscalados');
    const totalConsultasElem = document.getElementById('totalConsultas');
    const totalNoEscaladosElem = document.getElementById('totalNoEscalados');
    
    if (totalTicketsElem) totalTicketsElem.textContent = totalTickets;
    if (totalEscaladosElem) totalEscaladosElem.textContent = ticketsEscalados.length;
    if (totalConsultasElem) totalConsultasElem.textContent = ticketsConsultas.length;
    if (totalNoEscaladosElem) totalNoEscaladosElem.textContent = ticketsNoEscalados.length;
    
    console.log(`📊 KPIs: Total=${totalTickets}, Escalados=${ticketsEscalados.length}, Consultas=${ticketsConsultas.length}, NoEscalados=${ticketsNoEscalados.length}`);
    
    // ============================================
    // TABLA 1: Incidencias resueltas/cerradas SIN gestor de la lista
    // ============================================
    const GESTORES_EXCLUIDOS = [
        "carlosp@overskull.pe",
        "jairca@overskull.pe",
        "gheraldyaf@overskull.pe",
        "juant@overskull.pe",
        "davidcanales@larael.com",
        "stephaniar@overskull.pe",
        "marilynmq@overskull.pe" 
    ];
    
    const tabla1Tickets = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const gestorNormalizado = gestor ? gestor.toString().toLowerCase().trim() : '';
        const noEsGestorExcluido = !GESTORES_EXCLUIDOS.includes(gestorNormalizado);
        const estadoResueltoCerrado = (t.estado === 'Resuelto' || t.estado === 'Cerrado');
        
        return noEsGestorExcluido && estadoResueltoCerrado;
    });
    
    console.log(`📊 TABLA 1: ${tabla1Tickets.length} tickets - Resueltos/Cerrados SIN gestor`);
    
    const tabla1CountSpan = document.getElementById('tabla1Count');
    if (tabla1CountSpan) {
        tabla1CountSpan.innerHTML = `<span style="background: #22c55e22; padding: 2px 8px; border-radius: 12px; font-size: 0.8rem; margin-left: 10px;">${tabla1Tickets.length}</span>`;
    }
    
    const tabla1Body = document.getElementById('tabla1Body');
    if (tabla1Body) {
        if (tabla1Tickets.length === 0) {
            tabla1Body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 40px; color: #64748b;">No hay incidencias resueltas/cerradas sin asignación de gestor</td></tr>`;
        } else {
            tabla1Body.innerHTML = tabla1Tickets.map(t => {
                const fechaCreacion = obtenerFechaCreacion(t);
                const antiguedad = obtenerAntiguedad(t);
                let estadoColor = t.estado === 'Resuelto' ? '#22c55e' : '#10b981';
                return `
                    <tr style="cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05);" onclick="verDetalle('${t.name}')">
                        <td style="padding: 12px;"><div style="font-weight: 500;">${escapeHtml(t.asunto || 'Sin asunto')}</div><div style="font-size: 0.65rem; color: #64748b;">${escapeHtml(t.tipo_de_problema || 'ERP')}</div></td>
                        <td style="padding: 12px;"><span style="color: ${estadoColor}; background: ${estadoColor}22; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem;">${escapeHtml(t.estado)}</span></td>
                        <td style="padding: 12px; font-family: monospace; color: #60a5fa;">${escapeHtml(t.name)}</td>
                        <td style="padding: 12px; white-space: nowrap;"><div>📅 ${fechaCreacion}</div><div style="font-size: 0.65rem;">⏱️ ${antiguedad}</div></td>
                    </tr>
                `;
            }).join('');
        }
    }
    
    // ============================================
    // TABLA 2: Tickets asignados al gestor + tiene tarea
    // ============================================
    const tabla2Tickets = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const tieneGestor = gestor && gestor !== '';
        const tieneCodigoTarea = tieneTareaAsignada(t);
        const tieneEstadoTarea = (t.estado_tarea || '').toString().trim() !== '';
        
        return tieneGestor && tieneCodigoTarea && tieneEstadoTarea;
    });
    
    console.log(`📊 TABLA 2: ${tabla2Tickets.length} tickets - Asignados al gestor + tiene tarea`);
    
    const tabla2CountSpan = document.getElementById('tabla2Count');
    if (tabla2CountSpan) {
        tabla2CountSpan.innerHTML = `<span style="background: #3b82f622; padding: 2px 8px; border-radius: 12px; font-size: 0.8rem; margin-left: 10px;">${tabla2Tickets.length}</span>`;
    }
    
    const tabla2Body = document.getElementById('tabla2Body');
    if (tabla2Body) {
        if (tabla2Tickets.length === 0) {
            tabla2Body.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px;">No hay tickets asignados al gestor con tarea creada</td></tr>`;
        } else {
            tabla2Body.innerHTML = tabla2Tickets.map(t => {
                const gestor = obtenerGestor(t);
                const fechaCreacion = obtenerFechaCreacion(t);
                const antiguedad = obtenerAntiguedad(t);
                const codigoTarea = obtenerCodigoTarea(t);
                
                let estadoColor = '#94a3b8';
                if (t.estado === 'Resuelto') estadoColor = '#22c55e';
                else if (t.estado === 'Cerrado') estadoColor = '#10b981';
                else if (t.estado === 'Revisando') estadoColor = '#f59e0b';
                else if (t.estado === 'Abierto') estadoColor = '#3b82f6';
                else if (t.estado === 'Pendiente de Confirmacion') estadoColor = '#8b5cf6';
                else if (t.estado === 'Pendiente de Informacion') estadoColor = '#ef4444';
                
                return `
                    <tr style="cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05);" onclick="verDetalle('${t.name}')">
                        <td style="padding: 12px;"><div style="font-weight: 500;">${escapeHtml(t.asunto || 'Sin asunto')}</div><div style="font-size: 0.65rem; color: #64748b;">${escapeHtml(t.tipo_de_problema || 'ERP')}</div></td>
                        <td style="padding: 12px;"><span style="color: ${estadoColor}; background: ${estadoColor}22; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem;">${escapeHtml(t.estado)}</span></td>
                        <td style="padding: 12px; font-family: monospace; color: #60a5fa;">${escapeHtml(t.name)}</td>
                        <td style="padding: 12px;"><span style="color: #fbbf24;">${escapeHtml(gestor)}</span></td>
                        <td style="padding: 12px; font-family: monospace; color: #a78bfa;">${escapeHtml(codigoTarea)}</td>
                        <td style="padding: 12px; white-space: nowrap;"><div>📅 ${fechaCreacion}</div><div style="font-size: 0.65rem;">⏱️ ${antiguedad}</div></td>
                    </tr>
                `;
            }).join('');
        }
    }
    
    // ============================================
    // TABLA 3: Gestores específicos + Resuelto/Cerrado SIN tarea
    // ============================================
    const GESTORES_TABLA3 = [
        "carlosp@overskull.pe",
        "jairca@overskull.pe",
        "gheraldyaf@overskull.pe",
        "juant@overskull.pe",
        "davidcanales@larael.com",
        "stephaniar@overskull.pe",
        "marilynmq@overskull.pe"
    ];
    
    const tabla3Tickets = ticketsFiltrados.filter(t => {
        const gestor = obtenerGestor(t);
        const gestorNormalizado = gestor ? gestor.toString().toLowerCase().trim() : '';
        const esGestorValido = GESTORES_TABLA3.includes(gestorNormalizado);
        const noTieneCodigoTarea = !tieneTareaAsignada(t);
        const estadoResueltoCerrado = (t.estado === 'Resuelto' || t.estado === 'Cerrado');
        return esGestorValido && noTieneCodigoTarea && estadoResueltoCerrado;
    });
    
    const tabla3CountSpan = document.getElementById('tabla3Count');
    if (tabla3CountSpan) {
        tabla3CountSpan.innerHTML = `<span style="background: #f59e0b22; padding: 2px 8px; border-radius: 12px; font-size: 0.8rem; margin-left: 10px;">${tabla3Tickets.length}</span>`;
    }
    
    const tabla3Body = document.getElementById('tabla3Body');
    if (tabla3Body) {
        if (tabla3Tickets.length === 0) {
            tabla3Body.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px; color: #64748b;">No hay tickets de los gestores específicos resueltos/cerrados sin tarea</td></tr>`;
        } else {
            tabla3Body.innerHTML = tabla3Tickets.map(t => {
                const gestor = obtenerGestor(t);
                const fechaCreacion = obtenerFechaCreacion(t);
                const antiguedad = obtenerAntiguedad(t);
                
                let estadoColor = t.estado === 'Resuelto' ? '#22c55e' : '#10b981';
                
                return `
                    <tr style="cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05);" onclick="verDetalle('${t.name}')">
                        <td style="padding: 12px;"><div style="font-weight: 500;">${escapeHtml(t.asunto || 'Sin asunto')}</div><div style="font-size: 0.65rem; color: #64748b;">${escapeHtml(t.tipo_de_problema || 'ERP')}</div></td>
                        <td style="padding: 12px;"><span style="color: ${estadoColor}; background: ${estadoColor}22; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem;">${escapeHtml(t.estado)}</span></td>
                        <td style="padding: 12px; font-family: monospace; color: #60a5fa;">${escapeHtml(t.name)}</td>
                        <td style="padding: 12px;"><span style="color: #fbbf24;">${escapeHtml(gestor)}</span></td>
                        <td style="padding: 12px;"><span style="background: #ef444422; color: #ef4444; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem;"><i class="fa-solid fa-ban"></i> Sin tarea</span></td>
                        <td style="padding: 12px; white-space: nowrap;"><div>📅 ${fechaCreacion}</div><div style="font-size: 0.65rem;">⏱️ ${antiguedad}</div></td>
                    </tr>
                `;
            }).join('');
        }
    }
    
    // Actualizar título
    // Actualizar título
    const tituloFecha = document.querySelector('#modalReporteSemanas .modal-header h2');
    if (tituloFecha) {
        tituloFecha.innerHTML = `📊 Reporte Semanal/Mensual`;
    }
}

// ============================================
// FUNCIONES PARA ABRIR/CERRAR EL MODAL
// ============================================

function abrirModalReporteSemanas() {
    console.log("🟢 Abriendo modal de reporte...");
    
    const modal = document.getElementById('modalReporteSemanas');
    if (!modal) {
        console.error("❌ No se encontró el modal");
        return;
    }
    
    const hoy = new Date();
    const fechaMinimaStr = "2026-01-01";
    
    const fechaInicioInput = document.getElementById('reporteFechaInicio');
    const fechaFinInput = document.getElementById('reporteFechaFin');
    
    if (fechaInicioInput && !fechaInicioInput.value) {
        fechaInicioInput.value = fechaMinimaStr;
    }
    if (fechaFinInput && !fechaFinInput.value) {
        fechaFinInput.value = hoy.toISOString().split('T')[0];
    }
    
    modal.style.display = 'flex';
    renderizarReporteSemanas();
}

function cerrarModalReporteSemanas() {
    const modal = document.getElementById('modalReporteSemanas');
    if (modal) modal.style.display = 'none';
}

function resetearFiltrosReporte() {
    const hoy = new Date();
    const fechaMinimaStr = "2026-01-01";
    
    const fechaInicioInput = document.getElementById('reporteFechaInicio');
    const fechaFinInput = document.getElementById('reporteFechaFin');
    const tipoSelect = document.getElementById('reporteTipoFiltro');
    
    if (fechaInicioInput) fechaInicioInput.value = fechaMinimaStr;
    if (fechaFinInput) fechaFinInput.value = hoy.toISOString().split('T')[0];
    if (tipoSelect) tipoSelect.value = 'semanal';
    
    renderizarReporteSemanas();
}

// ============================================
// INICIALIZAR EVENTOS
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Inicializando Reporte Semanal/Mensual...");
    console.log(`📋 Gestores válidos para TABLA 3: ${GESTORES_VALIDOS.join(', ')}`);

    const btnExportExcel = document.getElementById('btnExportarReporteExcel');
    if (btnExportExcel) {
        btnExportExcel.addEventListener('click', exportarReporteExcel);
    }
    
    const btnReporte = document.getElementById('btnReporteSemanasMensual');
    if (btnReporte) btnReporte.addEventListener('click', abrirModalReporteSemanas);
    
    const btnCerrar = document.getElementById('closeReporteModalBtn');
    if (btnCerrar) btnCerrar.addEventListener('click', cerrarModalReporteSemanas);
    
    const btnAplicar = document.getElementById('btnAplicarFiltroReporte');
    if (btnAplicar) {
        btnAplicar.addEventListener('click', () => {
            const tipoSelect = document.getElementById('reporteTipoFiltro');
            if (tipoSelect) tipoSelect.value = 'personalizado';
            renderizarReporteSemanas();
        });
    }
    
    const btnReset = document.getElementById('btnResetFiltroReporte');
    if (btnReset) btnReset.addEventListener('click', resetearFiltrosReporte);
    
    const tipoSelect = document.getElementById('reporteTipoFiltro');
    if (tipoSelect) {
        tipoSelect.addEventListener('change', () => {
            if (tipoSelect.value === 'semanal' || tipoSelect.value === 'mensual') {
                renderizarReporteSemanas();
            }
        });
    }
    
    const modal = document.getElementById('modalReporteSemanas');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) cerrarModalReporteSemanas();
        });
    }
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('modalReporteSemanas');
            if (modal && modal.style.display === 'flex') cerrarModalReporteSemanas();
        }
    });
    
    console.log("✅ Inicialización completada");
});

// ============================================
// EXPORTAR A EXCEL CON 3 HOJAS
// ============================================

async function exportarReporteExcel() {
    if (!window.globalTickets || !Array.isArray(window.globalTickets)) {
        alert("No hay datos para exportar");
        return;
    }
    
    // Mostrar loading
    const btnExport = document.getElementById('btnExportarReporteExcel');
    const textoOriginal = btnExport?.innerHTML;
    if (btnExport) {
        btnExport.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generando Excel...';
        btnExport.disabled = true;
    }
    
    try {
        // Cargar la librería XLSX dinámicamente si no está disponible
        if (typeof XLSX === 'undefined') {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }
        
        // Obtener filtros actuales
        const tipoFiltro = document.getElementById('reporteTipoFiltro')?.value || 'semanal';
        const fechaInicioUser = document.getElementById('reporteFechaInicio')?.value;
        const fechaFinUser = document.getElementById('reporteFechaFin')?.value;
        
        // Aplicar filtro de fecha
        const { inicio, fin } = aplicarFiltroTipo(tipoFiltro, fechaInicioUser, fechaFinUser);
        
        let ticketsFiltrados = [...window.globalTickets];
        
        if (inicio) {
            ticketsFiltrados = ticketsFiltrados.filter(t => {
                const fechaStr = t.creation || t.created_at || '';
                if (!fechaStr) return false;
                const fechaTicket = new Date(fechaStr.split(' ')[0]);
                return fechaTicket >= inicio;
            });
        }
        
        if (fin) {
            ticketsFiltrados = ticketsFiltrados.filter(t => {
                const fechaStr = t.creation || t.created_at || '';
                if (!fechaStr) return false;
                const fechaTicket = new Date(fechaStr.split(' ')[0]);
                return fechaTicket <= fin;
            });
        }
        
        // ============================================
        // TABLA 1: Resueltas/Cerradas SIN gestor de la lista
        // ============================================
        const GESTORES_EXCLUIDOS = [
            "carlosp@overskull.pe",
            "jairca@overskull.pe",
            "gheraldyaf@overskull.pe",
            "juant@overskull.pe",
            "davidcanales@larael.com",
            "stephaniar@overskull.pe",
            "marilynmq@overskull.pe"
        ];
        
        const tabla1Data = ticketsFiltrados.filter(t => {
            const gestor = obtenerGestor(t);
            const gestorNormalizado = gestor ? gestor.toString().toLowerCase().trim() : '';
            const noEsGestorExcluido = !GESTORES_EXCLUIDOS.includes(gestorNormalizado);
            const estadoResueltoCerrado = (t.estado === 'Resuelto' || t.estado === 'Cerrado');
            return noEsGestorExcluido && estadoResueltoCerrado;
        }).map(t => ({
            "ID Incidencia": t.name || '---',
            "Asunto": t.asunto || 'Sin asunto',
            "Estado": t.estado || '---',
            "Tipo": t.tipo_de_problema || 'ERP',
            "Fecha Creación": obtenerFechaCreacion(t),
            "Gestor": obtenerGestor(t) || 'Sin gestor'
        }));
        
        // ============================================
        // TABLA 2: Gestor asignado + tiene tarea
        // ============================================
        const tabla2Data = ticketsFiltrados.filter(t => {
            const gestor = obtenerGestor(t);
            const tieneGestor = gestor && gestor !== '';
            const tieneCodigoTarea = tieneTareaAsignada(t);
            const tieneEstadoTarea = (t.estado_tarea || '').toString().trim() !== '';
            return tieneGestor && tieneCodigoTarea && tieneEstadoTarea;
        }).map(t => ({
            "ID Incidencia": t.name || '---',
            "Asunto": t.asunto || 'Sin asunto',
            "Estado": t.estado || '---',
            "Gestor": obtenerGestor(t) || 'No asignado',
            "Código Tarea": obtenerCodigoTarea(t),
            "Estado Tarea": t.estado_tarea || '---',
            "Fecha Creación": obtenerFechaCreacion(t)
        }));
        
        // ============================================
        // TABLA 3: Gestores específicos + Resuelto/Cerrado SIN tarea
        // ============================================
        const GESTORES_TABLA3 = [
            "carlosp@overskull.pe",
            "jairca@overskull.pe",
            "gheraldyaf@overskull.pe",
            "juant@overskull.pe",
            "davidcanales@larael.com",
            "stephaniar@overskull.pe"
        ];
        
        const tabla3Data = ticketsFiltrados.filter(t => {
            const gestor = obtenerGestor(t);
            const gestorNormalizado = gestor ? gestor.toString().toLowerCase().trim() : '';
            const esGestorValido = GESTORES_TABLA3.includes(gestorNormalizado);
            const noTieneCodigoTarea = !tieneTareaAsignada(t);
            const estadoResueltoCerrado = (t.estado === 'Resuelto' || t.estado === 'Cerrado');
            return esGestorValido && noTieneCodigoTarea && estadoResueltoCerrado;
        }).map(t => ({
            "ID Incidencia": t.name || '---',
            "Asunto": t.asunto || 'Sin asunto',
            "Estado": t.estado || '---',
            "Gestor": obtenerGestor(t) || 'No asignado',
            "Fecha Creación": obtenerFechaCreacion(t),
            "Antigüedad": obtenerAntiguedad(t)
        }));
        
        // Crear libro de Excel
        const wb = XLSX.utils.book_new();
        
        // Agregar hoja 1 (Tabla 1)
        const ws1 = XLSX.utils.json_to_sheet(tabla1Data);
        ws1['!cols'] = [{wch:15},{wch:40},{wch:12},{wch:12},{wch:18},{wch:25}];
        XLSX.utils.book_append_sheet(wb, ws1, "Resueltas sin gestor");
        
        // Agregar hoja 2 (Tabla 2)
        const ws2 = XLSX.utils.json_to_sheet(tabla2Data);
        ws2['!cols'] = [{wch:15},{wch:40},{wch:12},{wch:25},{wch:15},{wch:20},{wch:18}];
        XLSX.utils.book_append_sheet(wb, ws2, "Con gestor y tarea");
        
        // Agregar hoja 3 (Tabla 3)
        const ws3 = XLSX.utils.json_to_sheet(tabla3Data);
        ws3['!cols'] = [{wch:15},{wch:40},{wch:12},{wch:25},{wch:18},{wch:12}];
        XLSX.utils.book_append_sheet(wb, ws3, "Gestores sin tarea");
        
        // Generar nombre del archivo con fechas
        let fechaTexto = '';
        if (tipoFiltro === 'semanal') fechaTexto = 'Ultimos_7_dias';
        else if (tipoFiltro === 'mensual') fechaTexto = 'Ultimos_30_dias';
        else fechaTexto = `${fechaInicioUser || 'inicio'}_a_${fechaFinUser || 'hoy'}`;
        
        const ahora = new Date();
        const timestamp = `${ahora.getFullYear()}-${String(ahora.getMonth()+1).padStart(2,'0')}-${String(ahora.getDate()).padStart(2,'0')}`;
        const nombreArchivo = `Reporte_Tickets_${fechaTexto}_${timestamp}.xlsx`;
        
        // Descargar
        XLSX.writeFile(wb, nombreArchivo);
        
        // Mostrar resumen
        alert(`✅ Exportado correctamente:\n\n📊 Tabla 1: ${tabla1Data.length} tickets\n📊 Tabla 2: ${tabla2Data.length} tickets\n📊 Tabla 3: ${tabla3Data.length} tickets\n\n📁 Archivo: ${nombreArchivo}`);
        
    } catch (error) {
        console.error("Error al exportar:", error);
        alert("Error al generar el archivo Excel: " + error.message);
    } finally {
        if (btnExport) {
            btnExport.innerHTML = textoOriginal || '<i class="fa-solid fa-file-excel"></i> Exportar Excel (3 hojas)';
            btnExport.disabled = false;
        }
    }
}
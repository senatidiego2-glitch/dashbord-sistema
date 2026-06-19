// Configuración por defecto para Chart.js con tema oscuro
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = "'Inter', sans-serif";

//aqui 
// Añadir al inicio de script.js
// ============================================
// UTILIDADES GLOBALES
// ============================================

function normalizeText(text = '') {
    return String(text).trim().toLowerCase();
}

// ============================================
// SISTEMA DE COMENTARIOS ROTATIVOS (3 por estado)
// ============================================

let ultimoIndiceComentario = new Map();

const COMENTARIOS_POR_ESTADO = {
    "Abrir/Abierto": [
        "Buenas tardes, sea ha escalado con el gestor para que se realice la revisión de lo reportado"
    ],
    "Trabajando": [
        "Buenas tardes, el equipo de programación ya está trabajando en la tarea."
    ],
    "Pendiente de revisar": [
        "Buenas tardes, la incidencia se encuentra en etapas de pruebas antes que pase a producción"
    ],
    "En QA": [
        "Buenas tardes, la incidencia se encuentra en etapas de pruebas antes que pase a producción"
    ],
    "Rechazado por Mal Detalle": [
        "Buenas tardes, sea ha escalado con el gestor para que se realice la revisión de lo reportado"
    ],
    "Observado": [
        "Buenas tardes, se está dando prioridad al caso para su respectiva solución"
    ],
    "Aprobado para Subir": [
        "La incidencia se encuentra en la etapa final de ajustes por parte del área de programación, a fin de brindar una pronta solución."
    ],
    "Pendiente de Pull": [
        "Buenas tardes, los cambios serán reflejados al día siguiente",
        "Buenas se ha encontrado en observaciones al momento de la subida de cambios, se está agilizando la subida inmediatamente"
    ],
    "Cambios Subidos": [
        "Buenas tardes, se realizó la corrección de la incidencia. Por favor validar y confirmar."
    ],
    "Atrasado": [
        "Buenas tardes, la tarea ha pasado la fecha límite y estamos trabajando en reprogramarla."
    ],
    "Completado": [
        "Buenas tardes la incidencia ha sido corregida, verificarlo y brindar su confirmación"
    ],
    "Cancelado": [
        "Copiar el comentario del gestor y se envía el comentario mediante la incidencia"
    ]
};


function obtenerComentarioRotativo(estadoTarea, ticketId) {
    const comentarios = COMENTARIOS_POR_ESTADO[estadoTarea];
    
    if (!comentarios || comentarios.length === 0) {
        return `se ha actualizado el estado de su incidencia a: ${estadoTarea}`;
    }
    
    const key = `${ticketId}-${estadoTarea}`;
    let ultimoIndice = ultimoIndiceComentario.get(key) || -1;
    const siguienteIndice = (ultimoIndice + 1) % comentarios.length;
    ultimoIndiceComentario.set(key, siguienteIndice);
    
    console.log(`📝 Comentario rotativo: ${estadoTarea} - Índice ${siguienteIndice + 1}/${comentarios.length}`);
    
    return comentarios[siguienteIndice];
}




//finaliza

const ticketsList = document.getElementById('ticketsList');
const allTicketsTableBody = document.getElementById('allTicketsTableBody');
const reportTicketsTableBody = document.getElementById('reportTicketsTableBody');
let globalTickets = [];
let currentFilter = 'all'; 
const activeStatuses = ['Abierto', 'Revisando', 'Pendiente de Confirmacion', 'Pendiente de Informacion'];

// Modal elements
const modal = document.getElementById('incidenciaModal');
const modalBodyContent = document.getElementById('modalBodyContent');
const closeModalBtn = document.getElementById('closeModalBtn');

// Navigation logic
// Navegación del sidebar - BUSCA ESTE BLOQUE
document.querySelectorAll('.sidebar-nav .nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Cambiar clase active
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => el.classList.remove('active'));
        link.classList.add('active');
        
        // Ocultar todas las vistas
        document.querySelectorAll('.view-section').forEach(view => {
            view.style.display = 'none';
        });
        
        // Mostrar la vista seleccionada
        const targetId = link.getAttribute('data-target');
        const targetView = document.getElementById(targetId);
        if(targetView) {
            targetView.style.display = 'block';
        }
        
        // 👇 ESTAS SON LAS LÍNEAS QUE YA EXISTEN 👇
        if(targetId === 'reportes-view') {
            if(typeof renderReportsChart === 'function') renderReportsChart();
        }
        if(targetId === 'usuarios-view') {
            if(typeof renderNuevoDirectorio === 'function') renderNuevoDirectorio();
        }
        if(targetId === 'metricas-view') {
            console.log('📊 Abriendo métricas SLA');
            if(typeof renderMetricasView === 'function') renderMetricasView();
            if(typeof renderMetricasOperativas === 'function') renderMetricasOperativas();
            if(typeof renderEstadosIncidencias === 'function') renderEstadosIncidencias();
            if(typeof renderProductividad === 'function') renderProductividad();
            if(typeof renderEscalamiento === 'function') renderEscalamiento();
            if(typeof renderCalidadTable === 'function') renderCalidadTable();
            
            setTimeout(() => {
                document.getElementById('metricas-view').scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 300);
        }
        if(targetId === 'modulo-r-final') {
            console.log('📄 Abriendo Resumen Ejecutivo');
            if(typeof renderResumenEjecutivo === 'function') renderResumenEjecutivo();
            if(typeof renderProductividadEquipo === 'function') renderProductividadEquipo();
            if(typeof renderSaludIncidencias === 'function') renderSaludIncidencias();
        }
    });
});

document.getElementById('btnVerTodos')?.addEventListener('click', () => {
    document.querySelector('.sidebar-nav .nav-item[data-target="tickets-view"]').click();
    if(document.getElementById('stateFilterSelect')) {
        document.getElementById('stateFilterSelect').value = 'all';
        currentFilter = 'all';
        renderData();
    }
});

function setupKPIsClick() {
    const navigateToTickets = (filterVal) => {
        document.querySelector('.sidebar-nav .nav-item[data-target="tickets-view"]').click();
        if(document.getElementById('stateFilterSelect')) {
            document.getElementById('stateFilterSelect').value = filterVal;
            currentFilter = filterVal;
            renderData();
        }
    };
    document.getElementById('kpi-activas')?.addEventListener('click', () => navigateToTickets('activas_kpi'));
    document.getElementById('kpi-criticas')?.addEventListener('click', () => navigateToTickets('criticas_kpi'));
    document.getElementById('kpi-resueltas')?.addEventListener('click', () => navigateToTickets('resueltas_kpi'));
}
setupKPIsClick();

// Modal Logic
if(closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
}
window.addEventListener('click', (e) => {
    if(e.target === modal) {
        modal.style.display = 'none';
    }
});

function verDetalle(ticketId) {
    const ticket = globalTickets.find(t => t.name === ticketId);
    if(!ticket) return;

    let priority = (ticket.complejidad == 3 || ticket.estado == 'No detallado correctamente') ? 'alta' : (ticket.complejidad == 2 ? 'media' : 'baja');
    
    // Limpiar HTML del detalle de incidencia (eliminar etiquetas no deseadas)
    let detalleIncidencia = ticket.detalle_de_incidencia || 'N/A';
    // Eliminar etiquetas div y ql-editor pero mantener el contenido
    detalleIncidencia = detalleIncidencia.replace(/<div class="ql-editor read-mode">/g, '');
    detalleIncidencia = detalleIncidencia.replace(/<\/div>/g, '');
    // Mantener imágenes y párrafos
    detalleIncidencia = detalleIncidencia.replace(/<p><br><\/p>/g, '');
    
    // URL del ERP para abrir el ticket
    const erpUrl = `https://recursos-humanos-erp.shalom.com.pe/app/soporte-sistemas/${ticket.name}`;
    
    // Colores según estado
    let estadoColor = '#94a3b8';
    let estadoBg = 'rgba(148, 163, 184, 0.15)';
    if (ticket.estado === 'Revisando') {
        estadoColor = '#f59e0b';
        estadoBg = 'rgba(245, 158, 11, 0.15)';
    } else if (ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado') {
        estadoColor = '#22c55e';
        estadoBg = 'rgba(34, 197, 94, 0.15)';
    } else if (ticket.estado === 'Pendiente de Confirmacion') {
        estadoColor = '#8b5cf6';
        estadoBg = 'rgba(139, 92, 246, 0.15)';
    } else if (ticket.estado === 'Pendiente de Informacion') {
        estadoColor = '#ef4444';
        estadoBg = 'rgba(239, 68, 68, 0.15)';
    }
    
    // Icono según tipo de problema
    let tipoIcono = 'fa-desktop';
    let tipoColor = '#3b82f6';
    if (ticket.tipo_de_problema === 'Empresarial') {
        tipoIcono = 'fa-building';
        tipoColor = '#10b981';
    } else if (ticket.tipo_de_problema === 'Express') {
        tipoIcono = 'fa-truck-fast';
        tipoColor = '#f59e0b';
    } else if (ticket.tipo_de_problema === 'Redes') {
        tipoIcono = 'fa-network-wired';
        tipoColor = '#a855f7';
    }

    modalBodyContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
            <div>
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
                    <span style="background: ${estadoBg}; color: ${estadoColor}; padding: 4px 12px; border-radius: 20px; font-size: 0.7rem; font-weight: 600;">
                        ${escapeHtml(ticket.estado)}
                    </span>
                    <span style="color: ${tipoColor};">
                        <i class="fa-solid ${tipoIcono}"></i> ${escapeHtml(ticket.tipo_de_problema || 'ERP')}
                    </span>
                </div>
                <h3 style="color: #f1f5f9; margin: 8px 0 4px 0; font-size: 1.1rem;">${escapeHtml(ticket.asunto || 'Sin asunto')}</h3>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <code style="background: rgba(0,0,0,0.3); padding: 4px 8px; border-radius: 6px; font-size: 0.7rem; color: #60a5fa;">
                        ${escapeHtml(ticket.name)}
                    </code>
                    <a href="${erpUrl}" target="_blank" style="color: #60a5fa; text-decoration: none; font-size: 0.7rem; display: inline-flex; align-items: center; gap: 4px;">
                        <i class="fa-solid fa-external-link-alt"></i> Abrir en ERP
                    </a>
                </div>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 0.7rem; color: #64748b;">
                    <i class="fa-regular fa-calendar"></i> Creado: ${ticket.creation ? ticket.creation.split(' ')[0] : '-'}
                </div>
                ${ticket.fecha_resuelto ? `
                    <div style="font-size: 0.7rem; color: #22c55e; margin-top: 4px;">
                        <i class="fa-regular fa-circle-check"></i> Resuelto: ${ticket.fecha_resuelto.split(' ')[0]}
                    </div>
                ` : ''}
            </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 20px;">
            <div class="detail-card">
                <div class="detail-card-label">
                    <i class="fa-regular fa-user"></i> Gestor
                </div>
                <div class="detail-card-value">${escapeHtml(ticket.gestor || 'No asignado')}</div>
            </div>
            <div class="detail-card">
                <div class="detail-card-label">
                    <i class="fa-regular fa-building"></i> Sucursal
                </div>
                <div class="detail-card-value">${escapeHtml(ticket.sucursal || 'Central')}</div>
            </div>
            <div class="detail-card">
                <div class="detail-card-label">
                    <i class="fa-regular fa-chart-line"></i> Complejidad
                </div>
                <div class="detail-card-value">${escapeHtml(ticket.complejidad || 'No especificada')}</div>
            </div>
            <div class="detail-card">
                <div class="detail-card-label">
                    <i class="fa-regular fa-tag"></i> Tipo de Cierre
                </div>
                <div class="detail-card-value">${escapeHtml(ticket.tipo_de_cierre || 'Pendiente')}</div>
            </div>
        </div>

        <div class="detail-section">
            <div class="detail-section-title">
                <i class="fa-regular fa-file-lines"></i> Detalle de Incidencia
            </div>
            <div class="detail-section-content">
                ${detalleIncidencia || 'No hay detalles disponibles'}
            </div>
        </div>

        ${ticket.detalles_de_la_solucion && ticket.detalles_de_la_solucion !== 'N/A' ? `
            <div class="detail-section">
                <div class="detail-section-title" style="color: #22c55e;">
                    <i class="fa-regular fa-circle-check"></i> Detalles de la Solución
                </div>
                <div class="detail-section-content">
                    ${escapeHtml(ticket.detalles_de_la_solucion)}
                </div>
            </div>
        ` : ''}

        ${ticket.comments && ticket.comments !== 'N/A' ? `
            <div class="detail-section">
                <div class="detail-section-title" style="color: #f59e0b;">
                    <i class="fa-regular fa-comment"></i> Comentarios
                </div>
                <div class="detail-section-content">
                    ${escapeHtml(ticket.comments)}
                </div>
            </div>
        ` : ''}

        <div class="detail-footer">
            <button onclick="window.open('${erpUrl}', '_blank')" class="modal-btn-erp" style="background: rgba(59, 130, 246, 0.2); border: 1px solid rgba(59, 130, 246, 0.4);">
                <i class="fa-solid fa-external-link-alt"></i> Abrir en ERP
            </button>
            <button onclick="document.getElementById('incidenciaModal').style.display = 'none'" class="modal-btn-cerrar" style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1);">
                <i class="fa-regular fa-circle-xmark"></i> Cerrar
            </button>
        </div>
    `;
    modal.style.display = 'flex';
}

//aqui la avance 14/04/2026
async function enviarComentarioAutomatico(ticketId, estadoTarea, event) {
    const btn = event?.currentTarget || (event?.target);
    const originalText = btn ? btn.innerHTML : '';
    
    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        btn.disabled = true;
    }

    try {
        const response = await fetch('/api/send-comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                ticketId, 
                statusTarea: estadoTarea,
                ownerEmail: ''
            })
        });

        const result = await response.json();

        if (result.success) {
            if (btn) {
                btn.innerHTML = '<i class="fa-solid fa-check"></i> Enviado';
                btn.style.background = "rgba(34, 197, 94, 0.2)";
                btn.style.borderColor = "#22c55e";
                btn.style.color = "#22c55e";
                setTimeout(() => {
                    btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar';
                    btn.style.background = "#3b82f6";
                    btn.style.color = "white";
                    btn.disabled = false;
                }, 3000);
            }
            console.log(`✅ Comentario enviado a ${ticketId}`);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error("Error:", error);
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Reintentar';
            btn.disabled = false;
        }
        alert("Error al enviar: " + error.message);
    }
}


async function initDashboard() {
    const currentOrigin = window.location.origin; 
    const proxyInput = document.getElementById('proxyUrlConfig');
    const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : currentOrigin;

    // Precargar datos de Soporte Remoto (para que estén listos al navegar)
    window._remotoCache = null;
    fetch(proxyUrl + '/api/remoto/estadisticas')
        .then(r => r.json())
        .then(data => { if (data.ok) window._remotoCache = data; })
        .catch(() => {});

    try {
        // --- SOLUCIÓN PARA NGROK ---

        console.log('Dashboard init -> URL detectada:', proxyUrl);

        // Configuración de fecha (Hoy)
        const hoyObj = new Date();
        const hoyStr = `${hoyObj.getFullYear()}-${String(hoyObj.getMonth()+1).padStart(2,'0')}-${String(hoyObj.getDate()).padStart(2,'0')}`;
        const dashboardDateFilter = document.getElementById('dashboardDateFilter');
        
        if(dashboardDateFilter && !dashboardDateFilter.value) {
            dashboardDateFilter.value = hoyStr;
        }

        // Feedback visual de carga
        if(typeof ticketsList !== 'undefined' && ticketsList) {
            ticketsList.innerHTML = '<div style="padding: 20px; text-align: center;">Conectando con ERP... <i class="fa-solid fa-spinner fa-spin"></i></div>';
        }
        if(typeof allTicketsTableBody !== 'undefined' && allTicketsTableBody) {
            allTicketsTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Cargando incidencias...</td></tr>';
        }

        // Petición a la API usando la URL dinámica
        const response = await fetch(`${proxyUrl}/api/tickets`);
        
        if (!response.ok) {
            throw new Error(`Error del servidor: ${response.status}`);
        }

        const responseText = await response.text();
        const tickets = responseText ? JSON.parse(responseText) : [];
        console.log('Dashboard init -> tickets cargados:', Array.isArray(tickets) ? tickets.length : tickets);
        
        if(tickets.error) throw new Error(tickets.error);

        // Guardar en variable global y renderizar
        globalTickets = tickets;
        window.globalTickets = tickets;

        // ALERTAS DE NUEVAS INCIDENCIAS ABIERTAS
        if (typeof window.gestionarAlertasGlobales === 'function') {
            window.gestionarAlertasGlobales(tickets);
        }

        // NUEVA ALERTA DE COMENTARIOS (SOLO AGREGAR ESTO)
        if (typeof window.gestionarAlertasComentarios === 'function') {
            window.gestionarAlertasComentarios(tickets);
        }

        // Llamar a la función que dibuja los datos
        if (typeof renderData === 'function') {
            renderData();
        } else {
            console.warn("La función renderData() no está definida.");
        }

        // ============================================
        // 🆕 INICIAR VERIFICACIÓN DE COMENTARIOS DEL CREADOR
        // ============================================
        if (typeof window.iniciarVerificacionComentariosCreador === 'function') {
            window.iniciarVerificacionComentariosCreador();
            console.log("✅ Verificación de comentarios de CREADOR activada");
        }

    } catch (e) {
        console.error("Error en initDashboard:", e);
        
        const errorMsg = `
            <div style="padding: 20px; border-radius: 8px; background: rgba(239, 68, 68, 0.1); border-left: 4px solid #ef4444;">
                <h3 style="color: #ef4444; margin: 0 0 10px 0;">❌ Error al conectar con el ERP</h3>
                <p style="margin: 0 0 5px 0; color: #94a3b8;">${e.message}</p>
                <p style="margin: 0 0 10px 0; color: #fbbf24; font-size: 0.8rem;"><i class="fa-solid fa-spinner fa-spin"></i> Reintentando automáticamente...</p>
                <div style="font-size: 0.9rem; color: #cbd5e1; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 4px; margin-bottom: 10px; font-family: monospace;">
                    <strong>Posibles causas:</strong><br>
                    • Credenciales inválidas del ERP<br>
                    • El servidor del ERP no responde<br>
                    • Error de conexión/red<br>
                </div>
                <button onclick="document.querySelector('.sidebar-nav .nav-item[data-target=\\"configuracion-view\\"]').click(); checkErpConnection();" 
                    style="padding: 8px 16px; background: #3b82f6; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.9rem;">
                    🔧 Ir a Configuración
                </button>
            </div>
        `;
        
        if(typeof ticketsList !== 'undefined' && ticketsList) ticketsList.innerHTML = errorMsg;
        if(typeof allTicketsTableBody !== 'undefined' && allTicketsTableBody) allTicketsTableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px;">${errorMsg}</td></tr>`;
        if(typeof reportTicketsTableBody !== 'undefined' && reportTicketsTableBody) reportTicketsTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px;">${errorMsg}</td></tr>`;
    }
}
function hasGestorAsignado(t) {
    return !!(t.gestor && t.gestor.toString().trim().length > 0);
}

function isSupportActive(t) {
    return t.estado === 'Revisando' && 
           !hasGestorAsignado(t) && 
           t.tipo_de_problema !== 'Redes';
}

function isKpiActivas(t, selectedDate) {
    return isSupportActive(t);
}

function isKpiCriticas(t) {
    if (t.estado === 'Resuelto' || t.estado === 'Cerrado') return false;
    let tieneGestor = false;
    if (t._assign) {
         if (typeof t._assign === 'string' && t._assign.length > 3) tieneGestor = true;
         if (Array.isArray(t._assign) && t._assign.length > 0) tieneGestor = true;
    }
    if (t.gestor && t.gestor.toString().trim().length > 0) {
        tieneGestor = true;
    }
    if (!tieneGestor) return false;

    const dateField = t.fecha_asignado_al_gestor || t.creation || '';
    const parts = dateField.split(' ')[0].split('-');
    if (parts.length !== 3) return false;

    const assignedDate = new Date(parts[0], parts[1] - 1, parts[2]);
    const hoyObj = new Date();
    const hoyDate = new Date(hoyObj.getFullYear(), hoyObj.getMonth(), hoyObj.getDate());

    const diffTime = hoyDate - assignedDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 3;
}

function isKpiResueltas(t, hoyStr) {
    return (t.estado === 'Resuelto' || t.estado === 'Cerrado') && (t.fecha_resuelto || '').split(' ')[0] === hoyStr;
}

function getStatusBadgeClass(estado) {
    if (!estado) return 'badge default';
    const normalized = estado.toString().toLowerCase();
    if (normalized.includes('resuelto') || normalized.includes('cerrado')) return 'badge success';
    if (normalized.includes('pendiente de confirmacion')) return 'badge wine';
    if (normalized.includes('pendiente de informacion')) return 'badge orange';
    if (normalized.includes('revisando')) return 'badge warning';
    return 'badge';
}

function getAreaEncargada(estadoTarea) {
    if (!estadoTarea) return 'Revisar';
    const normalized = estadoTarea.toString().toLowerCase();
    if (normalized === 'abrir' || normalized === 'abierto' || normalized === 'observado' || normalized === 'pendiente de pull') return 'Revisar';
    if (normalized === 'trabajando' || normalized === 'aprobado para subir' || normalized === 'atrasado') return 'Programacion';
    if (normalized === 'pendiente de revisar' || normalized === 'subido a copia' || normalized === 'cambios subidos') return 'QA';
    if (normalized === 'en qa') return 'QA';
    if (normalized === 'rechazado por mal detalle') return 'Gestor';
    if (normalized === 'pendiente de pruebas por solicitante') return 'Gestion';
    if (normalized === 'completado') return 'Soporte';
    if (normalized === 'cancelado') return 'No revisar';
    return 'Revisar';
}

function renderData() {
    if(!globalTickets) return;
    
    const hoyObj = new Date();
    const yyyy = hoyObj.getFullYear();
    const mm = String(hoyObj.getMonth() + 1).padStart(2, '0');
    const dd = String(hoyObj.getDate()).padStart(2, '0');
    const hoyStr = `${yyyy}-${mm}-${dd}`;
    const selectedDate = document.getElementById('dashboardDateFilter')?.value || hoyStr;
    
    // KPI Counters
    let activasCount = globalTickets.filter(t => isKpiActivas(t, selectedDate)).length;
    let criticosCount = globalTickets.filter(t => isKpiCriticas(t)).length;
    let resueltasCount = globalTickets.filter(t => isKpiResueltas(t, selectedDate)).length;

    const kpiValues = document.querySelectorAll('.kpi-value');
    if(kpiValues.length >= 3) {
        kpiValues[0].innerText = activasCount;
        kpiValues[1].innerText = criticosCount;
        kpiValues[2].innerText = resueltasCount;
    }

    const dateFrom = document.getElementById('filterDateFrom')?.value || '';
    const dateTo = document.getElementById('filterDateTo')?.value || '';
    const ignoreDateFilters = ['all_active', 'activas_kpi', 'criticas_kpi', 'resueltas_kpi'].includes(currentFilter);
    const searchTerm = document.getElementById('globalSearch')?.value.trim().toLowerCase() || '';

    let filteredLists = globalTickets.filter(t => {
        if(!ignoreDateFilters) {
            if(dateFrom && t.creation && t.creation.split(' ')[0] < dateFrom) return false;
            if(dateTo && t.creation && t.creation.split(' ')[0] > dateTo) return false;
        }
        if(searchTerm) {
            const term = searchTerm;
            const code = (t.name || '').toLowerCase();
            const subject = (t.asunto || '').toLowerCase();
            if(!code.includes(term) && !subject.includes(term)) return false;
        }
        if(currentFilter === 'all') return true;
        if(currentFilter === 'all_active') return isSupportActive(t);
        if(currentFilter === 'activas_kpi') return isKpiActivas(t, selectedDate);
        if(currentFilter === 'criticas_kpi') return isKpiCriticas(t);
        if(currentFilter === 'resueltas_kpi') return isKpiResueltas(t, selectedDate);
        return t.estado === currentFilter;
    });

    // 1. Render Lista Reciente (Vista General)
    if(ticketsList) {
        ticketsList.innerHTML = '';
        if(filteredLists.length === 0) {
            ticketsList.innerHTML = '<div style="padding: 15px; text-align:center; color: var(--text-muted)">No hay incidencias que coincidan.</div>';
        }
        filteredLists.slice(0, 10).forEach(ticket => {
            let priority = (ticket.complejidad == 3 || ticket.estado == 'No detallado correctamente') ? 'alta' : (ticket.complejidad == 2 ? 'media' : 'baja');
            let iconColor = priority === 'alta' ? '#ef4444' : priority === 'media' ? '#f59e0b' : '#3b82f6';
            let iconBg = priority === 'alta' ? 'rgba(239,68,68,0.1)' : priority === 'media' ? 'rgba(245,158,11,0.1)' : 'rgba(59,130,246,0.1)';
            const div = document.createElement('div');
            div.className = 'ticket-item';
            div.addEventListener('click', () => verDetalle(ticket.name));
            div.innerHTML = `
                <div class="ticket-main">
                    <div class="ticket-icon" style="background:${iconBg}; color:${iconColor};">
                        <i class="fa-solid fa-desktop"></i>
                    </div>
                    <div class="ticket-info">
                        <h4>${ticket.asunto || 'Sin asunto'}</h4>
                        <p>${ticket.name} • ${ticket.sucursal || 'Sin sucursal'}</p>
                    </div>
                </div>
                <span class="${getStatusBadgeClass(ticket.estado)}">${ticket.estado.toUpperCase()}</span>
            `;
            ticketsList.appendChild(div);
        });
    }

    // 2. Render Tabla Completa (Vista Incidencias)
    if(allTicketsTableBody) {
        allTicketsTableBody.innerHTML = '';
        if(filteredLists.length === 0) {
            allTicketsTableBody.innerHTML = '<tr><td colspan="8" style="text-align:center; color: var(--text-muted)">No se encontraron incidencias activas.</td></tr>';
        }

        filteredLists.forEach(ticket => {
            const tr = document.createElement('tr');
            
            tr.onclick = (e) => {
                if (!e.target.closest('button')) verDetalle(ticket.name);
            };

            // Obtener tipo de cierre (con valor por defecto)
            let tipoCierre = ticket.tipo_de_cierre || 'No tiene';
            // Limpiar si es string vacío o null
            if (!tipoCierre || tipoCierre === '' || tipoCierre === 'null' || tipoCierre === 'undefined') {
                tipoCierre = 'No tiene';
            }
            
            // Estilo condicional para "No tiene"
            const cierreStyle = tipoCierre === 'No tiene' 
                ? 'color: #f59e0b; font-style: italic;' 
                : 'color: #94a3b8;';

            tr.innerHTML = `
                <td><strong>${ticket.name}</strong></td>
                <td style="max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${ticket.asunto}">${ticket.asunto || 'Sin asunto'}</td>
                <td><i class="fa-solid ${getIconForType(ticket.tipo_de_problema)}" style="margin-right: 6px; color: var(--text-muted)"></i>${ticket.tipo_de_problema || 'N/A'}</td>
                <td><span class="${getStatusBadgeClass(ticket.estado)}">${ticket.estado}</span></td>
                <td style="font-size: 0.8rem; color: var(--text-muted);">
                    <div>C: ${ticket.creation ? ticket.creation.split(' ')[0] : '-'}</div>
                    <div>R: ${ticket.fecha_resuelto ? ticket.fecha_resuelto.split(' ')[0] : '-'}</div>
                </td>
                <td>${ticket.sucursal || 'Sin sucursal'}</td>
                <td style="${cierreStyle}">${tipoCierre}</td>  <!-- NUEVA COLUMNA -->
                <td>
                    <button class="btn-accion" 
                            style="background: #3b82f6; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer;"
                            onclick="enviarComentarioAutomatico('${ticket.name}', '${ticket.estado_tarea}')">
                        <i class="fa-solid fa-paper-plane"></i>
                    </button>
                </td>
            `;
            allTicketsTableBody.appendChild(tr);
        });
    }
    
    renderUsuarios(globalTickets);
    renderGeneralChart();
    
    if(document.getElementById('reportes-view').style.display === 'block') {
         renderReportsChart();
    }

    updateRecipientCount();
    window.globalTickets = globalTickets;
    if (typeof renderStatusControlTable === 'function') {
        renderStatusControlTable();
    }
    if (typeof renderMetricasOperativas === 'function') {
        renderMetricasOperativas();
    }
}

function renderUsuarios(tickets) {
    const tbody = document.getElementById('usuariosTableBody');
    if(!tbody) return;
    const usersMap = {};
    
    tickets.forEach(t => {
        let assignStr = t._assign ? t._assign : 'Sin Asignar';
        if(typeof assignStr === 'string' && assignStr.startsWith('[')) {
            try { assignStr = JSON.parse(assignStr)[0]; } catch(e){}
        }
        
        if(!usersMap[assignStr]) usersMap[assignStr] = { revision: 0, pendientes: 0, escaladas: 0 };
        
        usersMap[assignStr].escaladas++;
        
        if(t.estado === 'Revisando') {
            usersMap[assignStr].revision++;
        } else if(['Abierto', 'Pendiente de Confirmacion', 'Pendiente de Informacion'].includes(t.estado)) {
            usersMap[assignStr].pendientes++;
        }
    });

    tbody.innerHTML = '';
    const sortedUsers = Object.keys(usersMap).sort((a,b) => usersMap[b].escaladas - usersMap[a].escaladas);
    
    if(sortedUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No hay gestores asignados activos.</td></tr>';
    }

    sortedUsers.forEach(u => {
        if(u === 'Sin Asignar' && usersMap[u].escaladas === 0) return;
        tbody.innerHTML += `
            <tr>
                <td><strong>${u}</strong></td>
                <td><span class="badge baja" style="background: rgba(59,130,246,0.1); color: #3b82f6;">${usersMap[u].revision}</span></td>
                <td><strong>${usersMap[u].escaladas}</strong></td>
                <td><span class="badge" style="background: rgba(148,163,184,0.1); color: var(--text-color);">${usersMap[u].pendientes}</span></td>
            </tr>
        `;
    });
}

function getIconForType(type) {
    if(type === 'ERP') return 'fa-desktop';
    if(type === 'Redes') return 'fa-network-wired';
    if(type === 'Express') return 'fa-truck-fast';
    if(type === 'Empresarial') return 'fa-building';
    return 'fa-ticket';
}

function renderGeneralChart() {
    if(!globalTickets) return;
    const canvas = document.getElementById('ticketsChart');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if(window.mainChartInst) window.mainChartInst.destroy();

    const filter = document.getElementById('chartFilter')?.value || 'Semanal';
    const hoy = new Date();
    let labels = [];
    let resueltasData = [];
    let nuevasData = [];
    let startDate, endDate;

    // Update header
    const header = document.querySelector('.chart-section .section-header h2');
    if(header) {
        header.textContent = filter === 'Semanal' ? 'Volumen de Incidencias (Esta semana)' : 'Volumen de Incidencias (Este mes)';
    }

    if(filter === 'Semanal') {
        // Current week, Monday to today if not complete
        const dayOfWeek = hoy.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
        const monday = new Date(hoy);
        monday.setDate(hoy.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        startDate = new Date(monday);
        endDate = new Date(hoy);
        
        const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
        for(let i = 0; i < 7; i++) {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);
            if(date <= hoy) {
                labels.push(days[i]);
                const dateStr = date.toISOString().split('T')[0];
                nuevasData.push(globalTickets.filter(t => (t.creation || '').split(' ')[0] === dateStr).length);
                resueltasData.push(globalTickets.filter(t => {
                    const created = (t.creation || '').split(' ')[0] === dateStr;
                    const closed = ['Resuelto', 'Cerrado'].includes(t.estado) && ((t.fecha_resuelto || t.fecha_cerrado) || '').split(' ')[0] === dateStr;
                    return created && closed;
                }).length);
            }
        }
    } else { // Mensual
        const year = hoy.getFullYear();
        const month = hoy.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        startDate = new Date(year, month, 1);
        endDate = new Date(year, month, daysInMonth);
        
        for(let d = 1; d <= daysInMonth; d++) {
            labels.push(d.toString());
            const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            nuevasData.push(globalTickets.filter(t => (t.creation || '').split(' ')[0] === dateStr).length);
            resueltasData.push(globalTickets.filter(t => {
                const created = (t.creation || '').split(' ')[0] === dateStr;
                const closed = ['Resuelto', 'Cerrado'].includes(t.estado) && ((t.fecha_resuelto || t.fecha_cerrado) || '').split(' ')[0] === dateStr;
                return created && closed;
            }).length);
        }
    }

    const gradientBlue = ctx.createLinearGradient(0, 0, 0, 400);
    gradientBlue.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
    gradientBlue.addColorStop(1, 'rgba(59, 130, 246, 0.0)');
    
    const gradientPurple = ctx.createLinearGradient(0, 0, 0, 400);
    gradientPurple.addColorStop(0, 'rgba(139, 92, 246, 0.5)');
    gradientPurple.addColorStop(1, 'rgba(139, 92, 246, 0.0)');
    
    window.mainChartInst = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Incidencias Resueltas',
                    data: resueltasData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.7)',
                    borderWidth: 1,
                    borderRadius: 4
                },
                {
                    label: 'Nuevas Incidencias',
                    data: nuevasData,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.7)',
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { 
                legend: { position: 'top' },
                tooltip: {
                    callbacks: {
                        afterLabel: function(context) {
                            const index = context.dataIndex;
                            const label = context.dataset.label;
                            const dateStr = getDateForIndex(index, filter);
                            return `Fecha: ${dateStr}`;
                        }
                    }
                }
            },
            scales: { 
                x: { grid: { display: false } }, 
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)' } } 
            },
            onClick: (event, elements) => {
                if(elements.length > 0) {
                    const element = elements[0];
                    const index = element.index;
                    const datasetIndex = element.datasetIndex;
                    const dateStr = getDateForIndex(index, filter);
                    const isResueltas = datasetIndex === 0;
                    showIncidentsForDate(dateStr, isResueltas);
                }
            }
        }
    });
}

function getDateForIndex(index, filter) {
    const hoy = new Date();
    if(filter === 'Semanal') {
        const dayOfWeek = hoy.getDay();
        const monday = new Date(hoy);
        monday.setDate(hoy.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        return date.toISOString().split('T')[0];
    } else {
        const year = hoy.getFullYear();
        const month = hoy.getMonth();
        return `${year}-${String(month+1).padStart(2,'0')}-${String(index+1).padStart(2,'0')}`;
    }
}

function showIncidentsForDate(dateStr, isResueltas) {
    const incidents = globalTickets.filter(t => {
        const checkDate = isResueltas ? (t.fecha_resuelto || '').split(' ')[0] : (t.creation || '').split(' ')[0];
        return checkDate === dateStr;
    });
    // Show in modal or something. For now, alert or populate a list.
    // Since no specific UI, perhaps open the tickets view filtered by date.
    document.querySelector('.sidebar-nav .nav-item[data-target="tickets-view"]').click();
    document.getElementById('filterDateFrom').value = dateStr;
    document.getElementById('filterDateTo').value = dateStr;
    currentFilter = 'all';
    document.getElementById('stateFilterSelect').value = 'all';
    renderData();
}

function renderReportsChart() {
    if(!globalTickets) return;
    
    // Set default date if empty
    const rDateFilter = document.getElementById('reportDateFilter');
    if(rDateFilter && !rDateFilter.value) {
        const hObj = new Date();
        rDateFilter.value = `${hObj.getFullYear()}-${String(hObj.getMonth()+1).padStart(2, '0')}-${String(hObj.getDate()).padStart(2, '0')}`;
    }

    const filterState = document.getElementById('reportStateFilter')?.value || '';
    const filterDate = rDateFilter?.value || '';

    const rTickets = globalTickets.filter(t => {
        if(filterState && t.estado !== filterState) return false;
        if(filterDate && t.creation && !t.creation.startsWith(filterDate)) return false;
        return true;
    });

    const canvas = document.getElementById('typeChart');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if(window.repsChartInst) window.repsChartInst.destroy();

    const stats = {};
    rTickets.forEach(t => {
        let tipo = t.tipo_de_problema || 'Otros';
        stats[tipo] = (stats[tipo] || 0) + 1;
    });

    const labels = Object.keys(stats);
    const data = Object.values(stats);

    window.repsChartInst = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#14b8a6', '#f43f5e'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right', labels: { color: '#f8fafc' } }
            },
            cutout: '70%'
        }
    });

    // Populate Report Tickets List
    if(reportTicketsTableBody) {
        reportTicketsTableBody.innerHTML = '';
        if(rTickets.length === 0) {
            reportTicketsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No hay incidencias para estos filtros.</td></tr>';
        }
        rTickets.forEach(ticket => {
            let priority = (ticket.complejidad == 3 || ticket.estado == 'No detallado correctamente') ? 'alta' : (ticket.complejidad == 2 ? 'media' : 'baja');
            const tr = document.createElement('tr');
            tr.addEventListener('click', () => verDetalle(ticket.name));
            
            tr.innerHTML = `
                <td><strong>${ticket.name}</strong></td>
                <td style="max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${ticket.asunto}">${ticket.asunto || 'Sin asunto'}</td>
                <td><span class="${getStatusBadgeClass(ticket.estado)}">${ticket.estado}</span></td>
                <td>${getAreaEncargada(ticket.estado_tarea)}</td>
                <td style="font-size: 0.8rem; color: var(--text-muted);">${ticket.creation ? ticket.creation.split(' ')[0] : '-'}</td>
            `;
            reportTicketsTableBody.appendChild(tr);
        });
    }
}

// Filtro Select Event
const filterSelect = document.getElementById('stateFilterSelect');
if(filterSelect) {
    filterSelect.addEventListener('change', (e) => {
        currentFilter = e.target.value;
        renderData();
    });
}

// Fechas Event
document.getElementById('filterDateFrom')?.addEventListener('change', renderData);
document.getElementById('filterDateTo')?.addEventListener('change', renderData);
document.getElementById('dashboardDateFilter')?.addEventListener('change', renderData);

// Chart Filter Event
document.getElementById('chartFilter')?.addEventListener('change', renderGeneralChart);

// Reportes Events
document.getElementById('reportDateFilter')?.addEventListener('change', renderReportsChart);
document.getElementById('reportStateFilter')?.addEventListener('change', renderReportsChart);

// Global search
const globalSearch = document.getElementById('globalSearch');
if(globalSearch) {
    globalSearch.addEventListener('input', () => {
        renderData();
    });
}

// Update Proxy URL Config Event
const proxyInput = document.getElementById('proxyUrlConfig');
if(proxyInput) {
    proxyInput.addEventListener('change', () => {
        initDashboard(); 
    });
}



// Arrancar App
//initDashboard();

// Este es el motor que arranca todo al abrir la página
function buscarTicketPorNumero(ticketId) {
    if (!Array.isArray(globalTickets)) return null;
    const idBuscado = String(ticketId || "").trim().toUpperCase();
    return globalTickets.find(t => String(t.name || "").trim().toUpperCase() === idBuscado) || null;
}

async function cargarMensajePorIncidencia() {
    const input = document.getElementById('singleTicketInput');
    const estadoInput = document.getElementById('singleTaskStatus');
    const mensajeTextarea = document.getElementById('singleMessageText');
    const info = document.getElementById('singleTicketInfo');

    if (!input || !estadoInput || !mensajeTextarea || !info) return;

    const ticketId = input.value.trim().toUpperCase();

    if (!ticketId) {
        estadoInput.value = '';
        mensajeTextarea.value = '';
        info.textContent = 'Ingresa una incidencia válida.';
        return;
    }

    const ticket = buscarTicketPorNumero(ticketId);

    if (!ticket) {
        estadoInput.value = '';
        mensajeTextarea.value = '';
        info.textContent = 'No se encontró la incidencia.';
        return;
    }

    const estadoTarea = String(ticket.estado_tarea || '').trim();

    if (!estadoTarea) {
        estadoInput.value = '';
        mensajeTextarea.value = '';
        info.textContent = `La incidencia ${ticketId} no tiene estado de tarea.`;
        return;
    }

    estadoInput.value = estadoTarea;
    info.textContent = `Incidencia encontrada: ${ticket.asunto || ticketId}`;

    try {
        const resp = await fetch(`/api/get-primer-nombre?owner=${encodeURIComponent(ticket.owner || '')}`);
        const data = await resp.json();
        const primerNombre = (data?.primerNombre || 'Usuario').trim();

        const mensajeBase = obtenerComentarioRotativo(estadoTarea, ticketId);
        const mensajeFinal = mensajeBase.replace("Buenas tardes", `Buenas tardes ${primerNombre}`);

        mensajeTextarea.value = mensajeFinal;
    } catch (error) {
        console.error('Error obteniendo primer nombre:', error);

        const mensajeBase = obtenerComentarioRotativo(estadoTarea, ticketId);
        mensajeTextarea.value = mensajeBase;
    }
}

async function enviarMensajePorIncidenciaManual() {
    const input = document.getElementById('singleTicketInput');
    const estadoInput = document.getElementById('singleTaskStatus');
    const mensajeTextarea = document.getElementById('singleMessageText');
    const boton = document.getElementById('btnSendSingleMessage');

    if (!input || !estadoInput || !mensajeTextarea || !boton) return;

    const ticketId = input.value.trim().toUpperCase();
    const estadoTarea = estadoInput.value.trim();
    const mensaje = mensajeTextarea.value.trim();

    if (!ticketId) {
        alert("Ingresa el número de incidencia.");
        return;
    }

    const ticket = buscarTicketPorNumero(ticketId);
    if (!ticket) {
        alert("No se encontró la incidencia.");
        return;
    }

    if (!estadoTarea) {
        alert("La incidencia no tiene estado de tarea.");
        return;
    }

    if (!mensaje) {
        alert("No hay mensaje para enviar.");
        return;
    }

    const textoOriginal = boton.innerHTML;

    try {
        boton.disabled = true;
        boton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';

        const response = await fetch('/api/send-comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ticketId: ticket.name,
                statusTarea: estadoTarea,
                ownerEmail: ticket.owner,
                mensajePersonalizado: mensaje
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data?.detail || data?.error || 'No se pudo enviar el comentario');
        }

        alert(`✅ Mensaje enviado a ${ticket.name}\n\n"${data.mensajeEnviado}"`);

        boton.innerHTML = '<i class="fa-solid fa-check"></i> Enviado';
        setTimeout(() => {
            boton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar';
            boton.disabled = false;
        }, 2000);

    } catch (error) {
        console.error("Error al enviar comentario:", error);
        alert(`Error al enviar comentario.\n\nDetalle: ${error.message}`);
        boton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar';
        boton.disabled = false;
    }
}

function updateRecipientCount() {
    // Ya no se usa en el nuevo formulario
}

// Polling ligero para alertas (mezcla cambios en globalTickets)
async function pollAlertas() {
    try {
        const proxyInput = document.getElementById('proxyUrlConfig');
        const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : window.location.origin;
        const resp = await fetch(`${proxyUrl}/api/tickets/alertas`);
        if (!resp.ok) return;
        const datos = await resp.json();
        if (!Array.isArray(datos)) return;
        console.log(`📡 Poll alertas: ${datos.length} tickets modificados recientemente`);

        if (datos.length === 0) {
            if (typeof window.gestionarAlertasGlobales === 'function') window.gestionarAlertasGlobales(window.globalTickets);
            return;
        }

        const mapa = new Map();
        if (window.globalTickets) window.globalTickets.forEach(t => mapa.set(t.name, t));
        datos.forEach(t => {
            const existente = mapa.get(t.name);
            if (existente) Object.assign(existente, t);
            else { mapa.set(t.name, t); if (window.globalTickets) window.globalTickets.push(t); }
        });

        if (typeof window.gestionarAlertasGlobales === 'function') window.gestionarAlertasGlobales(window.globalTickets);
        if (typeof window.gestionarAlertasComentarios === 'function') window.gestionarAlertasComentarios(window.globalTickets);
        if (typeof window.renderData === 'function') window.renderData();
    } catch(e) { console.error('pollAlertas error:', e); }
}

function initApp() {
    initDashboard();
    setTimeout(() => setInterval(pollAlertas, 20000), 30000);

    const inputIncidencia = document.getElementById('singleTicketInput');
    const btnSendSingleMessage = document.getElementById('btnSendSingleMessage');

    inputIncidencia?.addEventListener('change', cargarMensajePorIncidencia);
    inputIncidencia?.addEventListener('blur', cargarMensajePorIncidencia);
    btnSendSingleMessage?.addEventListener('click', enviarMensajePorIncidenciaManual);

    // Eventos de credenciales
    const btnSaveErpCreds = document.getElementById('btnSaveErpCreds');
    const btnCheckStatus = document.getElementById('btnCheckStatus');
    
    if (btnSaveErpCreds) {
        btnSaveErpCreds.addEventListener('click', saveErpCredentials);
    }
    
    if (btnCheckStatus) {
        btnCheckStatus.addEventListener('click', checkErpConnection);
    }
}

async function saveErpCredentials() {
    const user = document.getElementById('erpUserInput')?.value.trim();
    const pass = document.getElementById('erpPassInput')?.value.trim();
    const statusDiv = document.getElementById('credsSaveStatus');
    
    if (!user || !pass) {
        statusDiv.innerHTML = '<span style="color: #ef4444;">⚠️ Debes ingresar usuario y contraseña</span>';
        return;
    }
    
    try {
        const currentOrigin = window.location.origin;
        const proxyInput = document.getElementById('proxyUrlConfig');
        const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : currentOrigin;
        
        const response = await fetch(`${proxyUrl}/api/set-credentials`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user, pass })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            statusDiv.innerHTML = '<span style="color: #10b981;">✅ Credenciales guardadas correctamente</span>';
            document.getElementById('erpUserInput').value = '';
            document.getElementById('erpPassInput').value = '';
            setTimeout(() => {
                statusDiv.innerHTML = '';
                initDashboard(); // Recargar con nuevas credenciales
            }, 2000);
        } else {
            statusDiv.innerHTML = `<span style="color: #ef4444;">❌ Error: ${result.error}</span>`;
        }
    } catch (error) {
        statusDiv.innerHTML = `<span style="color: #ef4444;">❌ Error: ${error.message}</span>`;
    }
}

async function checkErpConnection() {
    const statusDiv = document.getElementById('statusCheckResult');
    statusDiv.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando conexión...';
    
    try {
        const currentOrigin = window.location.origin;
        const proxyInput = document.getElementById('proxyUrlConfig');
        const proxyUrl = (proxyInput && proxyInput.value.trim()) ? proxyInput.value.trim() : currentOrigin;
        
        const response = await fetch(`${proxyUrl}/api/status`);
        const status = await response.json();
        
        let html = '<div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 5px; font-family: monospace;">';
        html += `URL ERP: ${status.erpUrl}<br>`;
        html += `Usuario: ${status.user}<br>`;
        html += `Login Status: ${status.loginStatus ? '✅ Logueado' : '❌ No logueado'}<br>`;
        html += `Login Success: ${status.loginSuccess ? '✅ Sí' : '❌ No'}<br>`;
        
        if (status.loginSuccess) {
            html += '<span style="color: #10b981;">✅ Conexión al ERP exitosa</span>';
        } else {
            html += `<span style="color: #ef4444;">❌ Error de conexión: ${status.loginError}</span><br>`;
            if (status.errorDetail) {
                html += `<small>Detalle: ${JSON.stringify(status.errorDetail)}</small>`;
            }
        }
        
        html += '</div>';
        statusDiv.innerHTML = html;
    } catch (error) {
        statusDiv.innerHTML = `<span style="color: #ef4444;">❌ Error al verificar: ${error.message}</span>`;
    }
}

document.addEventListener('DOMContentLoaded', initApp);
//control-tabla.js 
function hanPasadoMasDeDosHoras(fechaTexto) {
    if (!fechaTexto) return false;

    const fecha = new Date(fechaTexto.replace(' ', 'T'));
    if (isNaN(fecha.getTime())) return false;

    const ahora = new Date();
    const diffMs = ahora - fecha;
    const diffHoras = diffMs / (1000 * 60 * 60);

    return diffHoras >= 2;
}

function escapeHtml(valor) {
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

async function enviarComentarioTicket(ticketId, estadoTarea, ownerEmail, event) {
    const boton = event?.currentTarget;
    const textoOriginal = boton ? boton.innerHTML : "";

    try {
        if (boton) {
            boton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando';
            boton.disabled = true;
        }

        const resp = await fetch('/api/send-comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ticketId,
                statusTarea: estadoTarea,
                ownerEmail: ownerEmail
            })
        });

        const data = await resp.json();

        if (!resp.ok) {
            throw new Error(data?.detail || data?.error || 'No se pudo enviar el comentario');
        }

        if (boton) {
            boton.innerHTML = '<i class="fa-solid fa-check"></i> Enviado';
            boton.style.background = "rgba(16, 185, 129, 0.2)";
            boton.style.borderColor = "#10b981";
            boton.style.color = "#10b981";
        }

        console.log(`✅ Comentario enviado: ${data.mensajeEnviado}`);
        
        // Opcional: mostrar notificación
        if (typeof mostrarNotificacion === 'function') {
            mostrarNotificacion(`✅ Mensaje enviado a ${ticketId}`, '#10b981');
        }

    } catch (error) {
        console.error('Error enviando comentario:', error);

        if (boton) {
            boton.innerHTML = textoOriginal || '<i class="fa-solid fa-paper-plane"></i> Enviar';
            boton.disabled = false;
        }

        alert(`No se pudo enviar el comentario a ${ticketId}.\n\nDetalle: ${error.message}`);
    }
}

function renderStatusControlTable() {
    const tbody = document.getElementById('statusControlBody');
    const contador = document.getElementById('taskCounter');
    const data = window.globalTickets || (typeof globalTickets !== 'undefined' ? globalTickets : null);

    if (!tbody || !Array.isArray(data)) return;

    const ticketsFiltrados = data.filter(t => {
        const estadoPrincipal = (t.estado || "").toLowerCase().trim();
        const tarea = (t.estado_tarea || "").trim();
        const creation = t.creation || "";

        return estadoPrincipal === "revisando"
            && tarea !== ""
            && hanPasadoMasDeDosHoras(creation);
    });

    if (contador) {
        contador.textContent = `${ticketsFiltrados.length} incidencias`;
    }

    tbody.innerHTML = '';

    ticketsFiltrados.forEach(t => {
        const row = document.createElement('tr');
        row.style.borderBottom = "1px solid rgba(255,255,255,0.05)";

        let colorEstadoTarea = '#94a3b8';
        const estTarea = String(t.estado_tarea || "").toLowerCase();

        if (estTarea.includes("completado") || estTarea.includes("subidos")) {
            colorEstadoTarea = "#10b981";
        } else if (
            estTarea.includes("trabajando") ||
            estTarea.includes("pendiente") ||
            estTarea.includes("atrasado")
        ) {
            colorEstadoTarea = "#f59e0b";
        } else if (estTarea.includes("qa") || estTarea.includes("pull")) {
            colorEstadoTarea = "#3b82f6";
        }

        const asunto = escapeHtml(t.asunto || 'Sin Asunto');
        const ticketId = String(t.name || '');
        const estadoTarea = String(t.estado_tarea || '');
        const tipoProblema = escapeHtml(t.tipo_de_problema || 'N/A');
        const estadoTareaHtml = escapeHtml(estadoTarea);
        const ticketIdHtml = escapeHtml(ticketId);

        row.innerHTML = `
            <td style="padding: 12px; color: #e2e8f0;">${asunto}</td>
            <td style="padding: 12px; font-weight: bold; color: #60a5fa;">${ticketIdHtml}</td>
            <td style="padding: 12px; text-align: center;">
                <button
                    class="btn-send-msg"
                    onclick='enviarComentarioTicket(${JSON.stringify(ticketId)}, ${JSON.stringify(estadoTarea)}, ${JSON.stringify(t.owner)}, event)'>
                    <i class="fa-solid fa-paper-plane"></i> Enviar
                </button>
            </td>
            <td style="padding: 12px;">
                <span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: bold; border: 1px solid rgba(245, 158, 11, 0.3);">
                    REVISANDO
                </span>
            </td>
            <td style="padding: 12px; color: #94a3b8;">${tipoProblema}</td>
            <td style="padding: 12px;">
                <span style="color: ${colorEstadoTarea}; font-weight: bold; text-transform: capitalize;">
                    ${estadoTareaHtml}
                </span>
            </td>
        `;

        tbody.appendChild(row);
    });
}





//SCrip para la tabla 


async function enviarComentario(ticketId, estadoTarea, ownerEmail) {
        function buscarTicketPorNumero(ticketId) {
        if (!Array.isArray(globalTickets)) return null;
        const idBuscado = String(ticketId || "").trim().toUpperCase();
        return globalTickets.find(t => String(t.name || "").trim().toUpperCase() === idBuscado) || null;
    }

    async function cargarMensajePorIncidencia() {
        const input = document.getElementById('singleTicketInput');
        const estadoInput = document.getElementById('singleTaskStatus');
        const mensajeTextarea = document.getElementById('singleMessageText');
        const info = document.getElementById('singleTicketInfo');

        if (!input || !estadoInput || !mensajeTextarea || !info) return;

        const ticketId = input.value.trim().toUpperCase();

        if (!ticketId) {
            estadoInput.value = '';
            mensajeTextarea.value = '';
            info.textContent = 'Ingresa una incidencia válida.';
            return;
        }

        const ticket = buscarTicketPorNumero(ticketId);

        if (!ticket) {
            estadoInput.value = '';
            mensajeTextarea.value = '';
            info.textContent = 'No se encontró la incidencia.';
            return;
        }

        const estadoTarea = String(ticket.estado_tarea || '').trim();

        if (!estadoTarea) {
            estadoInput.value = '';
            mensajeTextarea.value = '';
            info.textContent = `La incidencia ${ticketId} no tiene estado de tarea.`;
            return;
        }

        estadoInput.value = estadoTarea;
        info.textContent = `Incidencia encontrada: ${ticket.asunto || ticketId}`;

        try {
            const resp = await fetch(`/api/get-primer-nombre?owner=${encodeURIComponent(ticket.owner || '')}`);
            const data = await resp.json();
            const primerNombre = (data?.primerNombre || 'Usuario').trim();

            const mensajeBase = obtenerComentarioRotativo(estadoTarea, ticketId);
            const mensajeFinal = mensajeBase.replace("Buenas tardes", `Buenas tardes ${primerNombre}`);

            mensajeTextarea.value = mensajeFinal;
        } catch (error) {
            console.error('Error obteniendo primer nombre:', error);

            const mensajeBase = obtenerComentarioRotativo(estadoTarea, ticketId);
            mensajeTextarea.value = mensajeBase;
        }
    }

    async function enviarMensajePorIncidenciaManual() {
        const input = document.getElementById('singleTicketInput');
        const estadoInput = document.getElementById('singleTaskStatus');
        const mensajeTextarea = document.getElementById('singleMessageText');
        const boton = document.getElementById('btnSendSingleMessage');

        if (!input || !estadoInput || !mensajeTextarea || !boton) return;

        const ticketId = input.value.trim().toUpperCase();
        const estadoTarea = estadoInput.value.trim();
        const mensaje = mensajeTextarea.value.trim();

        if (!ticketId) {
            alert("Ingresa el número de incidencia.");
            return;
        }

        const ticket = buscarTicketPorNumero(ticketId);
        if (!ticket) {
            alert("No se encontró la incidencia.");
            return;
        }

        // --- DEBUG ---
        console.log("DEBUG: Preparando envío de comentario");
        console.log("DEBUG: ticketId:", ticket.name);
        console.log("DEBUG: estadoTarea:", estadoTarea);
        console.log("DEBUG: owner:", ticket.owner);
        console.log("DEBUG: mensaje:", mensaje);
        // -------------

        const payload = {
            ticketId: ticket.name,
            statusTarea: estadoTarea,
            ownerEmail: ticket.owner,
            mensajePersonalizado: mensaje
        };

        const textoOriginal = boton.innerHTML;

        try {
            boton.disabled = true;
            boton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';

            console.log("DEBUG: Enviando payload:", JSON.stringify(payload));

            const response = await fetch('/api/send-comment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            console.log("DEBUG: Respuesta del servidor:", data);

            if (!response.ok || !data.success) {
                throw new Error(data?.detail || data?.error || 'No se pudo enviar el comentario');
            }

            alert(`✅ Mensaje enviado a ${ticket.name}\n\n"${data.mensajeEnviado}"`);

            boton.innerHTML = '<i class="fa-solid fa-check"></i> Enviado';
            setTimeout(() => {
                boton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar';
                boton.disabled = false;
            }, 2000);

        } catch (error) {
            console.error("Error al enviar comentario:", error);
            alert(`Error al enviar comentario.\n\nDetalle: ${error.message}`);
            boton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar';
            boton.disabled = false;
        }
    }
    try {
        // Buscamos el botón para dar feedback visual
        const botones = document.querySelectorAll('.btn-accion');
        let btn;
        botones.forEach(b => {
            if(b.getAttribute('onclick') && b.getAttribute('onclick').includes(ticketId)) btn = b;
        });

        if(btn) {
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
            btn.disabled = true;
        }

        const response = await fetch('/api/send-comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                ticketId: ticketId, 
                estadoTarea: estadoTarea,
                ownerEmail: ownerEmail 
            })
        });

        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ¡Enviado a ${ticketId}!\n\nMensaje: "${data.mensajeEnviado}"`);
            if(btn) {
                btn.innerHTML = '<i class="fa-solid fa-check"></i>';
                btn.style.backgroundColor = '#22c55e'; // Verde éxito
            }
        } else {
            alert("Error: " + data.error);
            if(btn) {
                btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i>';
                btn.disabled = false;
            }
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Error al conectar con el servidor proxy");
    }
}

//FUNCION DEL SCRIPT PARA EXPORTAR A EXCEL
// --- LÓGICA PARA EXPORTAR A EXCEL ---
// --- LÓGICA PARA EXPORTAR A EXCEL ---
document.getElementById('btnExportarExcel')?.addEventListener('click', () => {
    if (!window.globalTickets || window.globalTickets.length === 0) {
        alert("No hay datos en la tabla para exportar.");
        return;
    }

    // ============================================
    // 🔥 CRÍTICO: LEER EL VALOR ACTUAL DEL SELECT DIRECTAMENTE
    // ============================================
    const selectElement = document.getElementById('stateFilterSelect');
    const currentFilter = selectElement ? selectElement.value : (window.currentFilter || 'all');
    
    const searchTerm = document.getElementById('globalSearch')?.value.trim().toLowerCase() || '';
    const dateFrom = document.getElementById('filterDateFrom')?.value || '';
    const dateTo = document.getElementById('filterDateTo')?.value || '';
    
    const hoyObj = new Date();
    const hoyStr = `${hoyObj.getFullYear()}-${String(hoyObj.getMonth()+1).padStart(2,'0')}-${String(hoyObj.getDate()).padStart(2,'0')}`;
    
    // Mostrar en consola para debug
    console.log('═══════════════════════════════════════════════════');
    console.log(`📊 EXPORTANDO con filtro: "${currentFilter}"`);
    console.log(`   Fecha desde: ${dateFrom || 'ninguna'}`);
    console.log(`   Fecha hasta: ${dateTo || 'ninguna'}`);
    console.log(`   Total tickets en memoria: ${window.globalTickets.length}`);
    console.log('═══════════════════════════════════════════════════');
    
    // ============================================
    // FUNCIONES DE FILTRADO
    // ============================================
    function isSupportActive(t) {
        return t.estado === 'Revisando' && 
               (!t.gestor || t.gestor.toString().trim().length === 0) && 
               t.tipo_de_problema !== 'Redes';
    }
    
    function isKpiActivas(t) {
        return isSupportActive(t);
    }
    
    // ============================================
    // FUNCIÓN CORREGIDA PARA EXPORTACIÓN
    // Reemplazar la función isKpiCriticas dentro del exportador
    // ============================================

    function isKpiCriticas(t) {
        // 1. Excluir resueltos/cerrados
        if (t.estado === 'Resuelto' || t.estado === 'Cerrado') return false;
        
        // 2. Verificar si TIENE gestor asignado (misma lógica que la vista)
        let tieneGestor = false;
        
        // Buscar en _assign
        if (t._assign) {
            if (typeof t._assign === 'string' && t._assign.length > 3) tieneGestor = true;
            if (Array.isArray(t._assign) && t._assign.length > 0) tieneGestor = true;
        }
        // Buscar en campo gestor
        if (t.gestor && t.gestor.toString().trim().length > 0) tieneGestor = true;
        
        // Si no tiene gestor, no es crítica
        if (!tieneGestor) return false;
        
        // 3. Obtener fecha (usar creation como principal, no fecha_asignado_al_gestor)
        // ¡Este es el CAMBIO CLAVE!
        const dateField = t.creation || '';
        if (!dateField) return false;
        
        const parts = dateField.split(' ')[0].split('-');
        if (parts.length !== 3) return false;
        
        const ticketDate = new Date(parts[0], parts[1] - 1, parts[2]);
        const hoyObj = new Date();
        const hoyDate = new Date(hoyObj.getFullYear(), hoyObj.getMonth(), hoyObj.getDate());
        
        const diffTime = hoyDate - ticketDate;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        // 4. Es crítica si tiene gestor y el ticket tiene más de 3 días desde su creación
        return diffDays > 3;
    }
    
    function isKpiResueltas(t) {
        return (t.estado === 'Resuelto' || t.estado === 'Cerrado') && 
               (t.fecha_resuelto || '').split(' ')[0] === hoyStr;
    }
    
    // ============================================
    // APLICAR FILTROS
    // ============================================
    let filteredTickets = [];
    let ticketsPorEstado = {}; // Para debug
    
    for (const t of window.globalTickets) {
        // Contar por estado (solo para debug)
        const estado = t.estado || 'Sin estado';
        ticketsPorEstado[estado] = (ticketsPorEstado[estado] || 0) + 1;
        
        // FILTRO POR FECHA
        if (dateFrom && t.creation && t.creation.split(' ')[0] < dateFrom) continue;
        if (dateTo && t.creation && t.creation.split(' ')[0] > dateTo) continue;
        
        // FILTRO POR BÚSQUEDA
        if (searchTerm) {
            const code = (t.name || '').toLowerCase();
            const subject = (t.asunto || '').toLowerCase();
            if (!code.includes(searchTerm) && !subject.includes(searchTerm)) continue;
        }
        
        // FILTRO POR ESTADO
        let incluir = false;
        
        if (currentFilter === 'all') {
            incluir = true;
        }
        else if (currentFilter === 'all_active') {
            incluir = isSupportActive(t);
        }
        else if (currentFilter === 'activas_kpi') {
            incluir = isKpiActivas(t);
        }
        else if (currentFilter === 'criticas_kpi') {
            incluir = isKpiCriticas(t);
        }
        else if (currentFilter === 'resueltas_kpi') {
            incluir = isKpiResueltas(t);
        }
        else {
            // Para: Abierto, Revisando, Pendiente de Confirmacion, Pendiente de Informacion
            incluir = t.estado === currentFilter;
        }
        
        if (incluir) {
            filteredTickets.push(t);
        }
    }
    
    // Mostrar estadísticas en consola
    console.log('📊 Tickets por estado (totales):');
    Object.keys(ticketsPorEstado).sort().forEach(est => {
        console.log(`   ${est}: ${ticketsPorEstado[est]}`);
    });
    console.log(`\n🎯 Tickets seleccionados con filtro "${currentFilter}": ${filteredTickets.length}`);
    
    if (filteredTickets.length === 0) {
        alert(`No hay tickets con el filtro "${currentFilter}" para exportar.\n\nVerifica la consola (F12) para más detalles.`);
        return;
    }
    
    // ============================================
    // GENERAR CSV
    // ============================================
    const encabezados = ["ID Ticket", "Asunto", "Estado", "Gestor", "Sucursal", "Fecha Creación", "Fecha Resolución", "Tipo de Problema", "Complejidad", "Tipo de Cierre"];
    let csvContent = "\uFEFF" + encabezados.join(";") + "\n";
    
    filteredTickets.forEach(t => {
        const limpiarTexto = (texto) => {
            if (!texto) return '';
            return String(texto)
                .replace(/"/g, '""')
                .replace(/;/g, ',')
                .replace(/\n/g, ' ')
                .replace(/\r/g, ' ');
        };
        
        let tipoCierre = t.tipo_de_cierre || 'No tiene';
        if (!tipoCierre || tipoCierre === '' || tipoCierre === 'null' || tipoCierre === 'undefined') {
            tipoCierre = 'No tiene';
        }
        
        const fila = [
            limpiarTexto(t.name),
            limpiarTexto(t.asunto) || "Sin asunto",
            limpiarTexto(t.estado),
            limpiarTexto(t.gestor) || "No asignado",
            limpiarTexto(t.sucursal) || "Central",
            t.creation || "",
            t.fecha_resuelto || "",
            limpiarTexto(t.tipo_de_problema) || "ERP",
            limpiarTexto(t.complejidad) || "0",
            limpiarTexto(tipoCierre)
        ];
        csvContent += fila.join(";") + "\n";
    });
    
    // ============================================
    // DESCARGAR
    // ============================================
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    const fechaActual = new Date().toLocaleDateString().replace(/\//g, '-');
    
    const nombresFiltros = {
        'all': 'Todas',
        'all_active': 'Todos_activos',
        'activas_kpi': 'Activas_KPI',
        'criticas_kpi': 'Criticas_KPI',
        'resueltas_kpi': 'Resueltas_Hoy_KPI'
    };
    
    const filtroLegible = nombresFiltros[currentFilter] || currentFilter;
    const nombreArchivo = `Reporte_Tickets_${filtroLegible}_${fechaActual}.csv`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", nombreArchivo);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    // Notificación
    if (typeof mostrarNotificacion === 'function') {
        mostrarNotificacion(`📊 Exportados ${filteredTickets.length} tickets con filtro: ${filtroLegible}`, '#10b981');
    } else {
        alert(`✅ Exportados ${filteredTickets.length} tickets con filtro: ${filtroLegible}\n\nVer consola (F12) para detalles.`);
    }
});

// ============================================
// FECHA LÍMITE: 1 DE ENERO DE 2026
// ============================================
const FECHA_LIMITE = new Date("2026-01-01T00:00:00");

function esTicketPosteriorAbril2026(ticket) {
    const fechaStr = ticket.creation || ticket.created_at || '';
    if (!fechaStr) return false;
    const fechaParte = fechaStr.split(' ')[0];
    const fechaTicket = new Date(fechaParte + "T00:00:00");
    return fechaTicket >= FECHA_LIMITE;
}

function renderTablaSinTarea() {
    const tbody = document.getElementById('sinTareaTableBody');
    const counter = document.getElementById('sinTareaCounter');
    
    if (!tbody) return;
    if (!window.globalTickets) {
        tbody.innerHTML = `<tr><td colspan="7">Cargando...<\/td><\/tr>`;
        return;
    }
    
    // LISTA DE GESTORES PERMITIDOS (EXACTAMENTE ESTOS 6)
    const GESTORES_PERMITIDOS = [
        "carlosp@overskull.pe",
        "jairca@overskull.pe",
        "gheraldyaf@overskull.pe",
        "juant@overskull.pe", 
        "davidcanales@larael.com",
        "stephaniar@overskull.pe"
    ];
    
    // Función para obtener el gestor del ticket
    function getGestor(t) {
        if (t.gestor && t.gestor.trim()) return t.gestor.trim().toLowerCase();
        if (t._assign) {
            if (typeof t._assign === 'string') {
                if (t._assign.startsWith('[')) {
                    try {
                        let parsed = JSON.parse(t._assign);
                        if (parsed[0]) return parsed[0].toLowerCase();
                    } catch(e) {}
                }
                return t._assign.toLowerCase();
            }
            if (Array.isArray(t._assign) && t._assign[0]) return t._assign[0].toLowerCase();
        }
        return null;
    }
    
    // Filtrar tickets:
    // 1. Gestor está en la lista permitida
    // 2. codigo_tarea está VACÍO (no tiene tarea)
    // 3. Estado NO es Resuelto NI Cerrado
    let filtrados = window.globalTickets.filter(t => {
        const gestor = getGestor(t);
        const esPermitido = gestor && GESTORES_PERMITIDOS.includes(gestor);
        const noTieneTarea = !t.codigo_tarea || t.codigo_tarea === '' || t.codigo_tarea === null;
        // EXCLUIR Resuelto y Cerrado
        const estadoValido = t.estado !== 'Resuelto' && t.estado !== 'Cerrado';
        
        return esPermitido && noTieneTarea && estadoValido;
    });
    
    console.log("Tickets filtrados (solo gestores permitidos SIN tarea y NO Resuelto/Cerrado):", filtrados.length);
    filtrados.forEach(t => {
        console.log(`  - ${t.name} | Gestor: ${getGestor(t)} | Estado: ${t.estado} | codigo_tarea: "${t.codigo_tarea || 'VACÍO'}"`);
    });
    
    // Actualizar contador
    if (counter) {
        counter.textContent = filtrados.length;
        // Cambiar color del contador
        if (filtrados.length > 0) {
            counter.style.background = "#ef4444";
            counter.style.color = "white";
        } else {
            counter.style.background = "#22c55e";
            counter.style.color = "white";
        }
    }
    
    if (filtrados.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:40px;">
            <i class="fa-solid fa-check-circle" style="font-size: 2rem; margin-bottom: 10px; display: block; color: #22c55e;"></i>
            No hay incidencias pendientes de tarea para los gestores seleccionados.
        <\/td><\/tr>`;
        return;
    }
    
    // Ordenar por fecha (más reciente primero)
    filtrados.sort((a, b) => {
        const fechaA = a.creation || a.created_at || '';
        const fechaB = b.creation || b.created_at || '';
        return fechaB.localeCompare(fechaA);
    });
    
    // Renderizar tabla
    tbody.innerHTML = filtrados.map(t => {
        const ticketId = t.name || '---';
        const asunto = t.asunto || 'Sin asunto';
        const estado = t.estado || 'Desconocido';
        const gestor = getGestor(t) || 'No asignado';
        const linkERP = `https://recursos-humanos-erp.shalom.com.pe/app/soporte-sistemas/${ticketId}`;
        
        // Color según estado
        let estadoColor = '#94a3b8';
        if (estado === 'Revisando') estadoColor = '#f59e0b';
        else if (estado === 'Pendiente de Confirmacion') estadoColor = '#8b5cf6';
        else if (estado === 'Pendiente de Informacion') estadoColor = '#ef4444';
        else if (estado === 'Abierto') estadoColor = '#3b82f6';
        // Resuelto y Cerrado ya no aparecen, pero por si acaso
        else if (estado === 'Resuelto' || estado === 'Cerrado') estadoColor = '#22c55e';
        
        return `
            <tr>
                <td style="padding: 12px; max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(asunto)}">
                    ${escapeHtml(asunto)}
                <\/td>
                <td style="padding: 12px; font-family: monospace; font-weight: bold; color: #60a5fa;">
                    ${escapeHtml(ticketId)}
                <\/td>
                <td style="padding: 12px; text-align: center;">
                    <button class="btn-copiar-link" onclick="copiarLink('${linkERP}', this)">
                        <i class="fa-regular fa-copy"></i> Copiar
                    </button>
                <\/td>
                <td style="padding: 12px;">
                    <span style="color: ${estadoColor}; font-weight: 500;">${escapeHtml(estado)}</span>
                <\/td>
                <td style="padding: 12px;">
                    <span class="badge-sin-tarea">
                        <i class="fa-solid fa-exclamation-triangle"></i> Sin Tarea
                    </span>
                <\/td>
                <td style="padding: 12px;">
                    <span style="color: #fbbf24;">
                        <i class="fa-solid fa-user-tie"></i> ${escapeHtml(gestor)}
                    </span>
                <\/td>
                <td style="padding: 12px; text-align: center;">
                    <button onclick="window.open('${linkERP}', '_blank')" class="btn-copiar-link" style="background: rgba(34, 197, 94, 0.15); border-color: #22c55e; color: #4ade80;">
                        <i class="fa-solid fa-external-link-alt"></i> Abrir
                    </button>
                <\/td>
              
        `;
    }).join('');
}
// ============================================
// INICIALIZAR LA TABLA DE GESTORES
// ============================================

// Función para forzar la carga
function cargarTablaGestores() {
    console.log("🔄 Cargando tabla de gestores...");
    if (typeof renderTablaSinTarea === 'function') {
        renderTablaSinTarea();
    } else {
        console.log("❌ renderTablaSinTarea no está definida");
    }
}

// Al hacer clic en "Configuración" en el sidebar
document.querySelectorAll('.sidebar-nav .nav-item').forEach(link => {
    link.addEventListener('click', () => {
        const targetId = link.getAttribute('data-target');
        if (targetId === 'configuracion-view') {
            // Esperar un poco a que se cargue la vista
            setTimeout(cargarTablaGestores, 500);
        }
    });
});

// Al hacer clic en el botón "Refrescar"
const btnRefrescar = document.getElementById('btnRefrescarSinTarea');
if (btnRefrescar) {
    btnRefrescar.addEventListener('click', () => {
        console.log("🔄 Botón Refrescar clickeado");
        cargarTablaGestores();
    });
}

// Si ya estamos en Configuración al cargar la página
if (document.getElementById('configuracion-view') && 
    document.getElementById('configuracion-view').style.display !== 'none') {
    setTimeout(cargarTablaGestores, 1000);
}

let _lastTicketSig = '';
setInterval(() => {
    const configView = document.getElementById('configuracion-view');
    if (configView && configView.style.display !== 'none') {
        if (window.globalTickets && window.globalTickets.length > 0) {
            const sig = globalTickets.length + '|' + (globalTickets[0]?.name || '');
            if (sig !== _lastTicketSig) {
                _lastTicketSig = sig;
                renderTablaSinTarea();
            }
        }
    }
}, 10000);

// ============================================
// NUEVA SECCIÓN: REPORTE MÉTRICAS SLA
// ============================================

// Configurar fechas por defecto (últimos 30 días)
function configurarFechasSLA() {
    console.log('🟢 configurarFechasSLA() ejecutándose');
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hoy.getDate() - 30);
    
    const fechaDesde = document.getElementById('slaFechaDesde');
    const fechaHasta = document.getElementById('slaFechaHasta');
    
    console.log('Fecha Desde element:', fechaDesde);
    console.log('Fecha Hasta element:', fechaHasta);
    
    if (fechaDesde && !fechaDesde.value) {
        fechaDesde.value = hace30Dias.toISOString().split('T')[0];
        console.log('Fecha Desde set to:', fechaDesde.value);
    }
    if (fechaHasta && !fechaHasta.value) {
        fechaHasta.value = hoy.toISOString().split('T')[0];
        console.log('Fecha Hasta set to:', fechaHasta.value);
    }
}

// Calcular tiempo entre dos fechas (en minutos)
function calcularMinutosDiferencia(fechaInicio, fechaFin) {
    if (!fechaInicio || !fechaFin) return null;
    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);
    if (isNaN(inicio) || isNaN(fin)) return null;
    return Math.round((fin - inicio) / (1000 * 60));
}

// Calcular tiempo entre dos fechas (en horas)
function calcularHorasDiferencia(fechaInicio, fechaFin) {
    const minutos = calcularMinutosDiferencia(fechaInicio, fechaFin);
    return minutos !== null ? (minutos / 60).toFixed(2) : null;
}

// Obtener fecha de creación del ticket
function getTicketCreation(ticket) {
    return ticket.creation || ticket.created_at || null;
}

// Obtener fecha cuando pasó a "Revisando" (primera respuesta)
// Buscar en el historial o usar el campo estado_revisando_desde si existe
function getFechaRevisando(ticket) {
    // Si el ticket tiene un campo que indique cuándo pasó a Revisando
    if (ticket.fecha_revisando) return ticket.fecha_revisando;
    if (ticket.revisando_desde) return ticket.revisando_desde;
    
    // Si el estado actual es Revisando, usar fecha de creación como aproximación
    if (ticket.estado === 'Revisando') return ticket.creation;
    
    return null;
}

// Obtener fecha de resolución
function getFechaResolucion(ticket) {
    return ticket.fecha_resuelto || ticket.fecha_cierre || ticket.closed_at || null;
}

// Calcular SLA de respuesta (cumple si ≤ 15 minutos)
function calcularSLARespuesta(ticket) {
    const fechaCreacion = getTicketCreation(ticket);
    const fechaRevisando = getFechaRevisando(ticket);
    
    if (!fechaCreacion || !fechaRevisando) return { minutos: null, cumple: null };
    
    const minutos = calcularMinutosDiferencia(fechaCreacion, fechaRevisando);
    if (minutos === null) return { minutos: null, cumple: null };
    
    return {
        minutos: minutos,
        cumple: minutos <= 15
    };
}

// Calcular SLA de resolución (cumple si ≤ 3 días = 4320 minutos)
function calcularSLAResolucion(ticket) {
    const fechaRevisando = getFechaRevisando(ticket);
    const fechaResolucion = getFechaResolucion(ticket);
    
    if (!fechaRevisando || !fechaResolucion) return { horas: null, minutos: null, cumple: null };
    if (ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') return { horas: null, minutos: null, cumple: null };
    
    const minutos = calcularMinutosDiferencia(fechaRevisando, fechaResolucion);
    if (minutos === null) return { horas: null, minutos: null, cumple: null };
    
    return {
        minutos: minutos,
        horas: (minutos / 60).toFixed(2),
        cumple: minutos <= 4320  // 3 días = 4320 minutos
    };
}

// Calcular SLA de descarte (menos de 2 horas)
// NOTA: Para esto necesitas consultar el endpoint de descarte
async function calcularSLADescarte(ticket) {
    // Si no tiene sin_descarte o es 0, no aplica (está bien)
    if (!ticket.sin_descarte || ticket.sin_descarte === 0) {
        return { minutos: 0, cumple: true, mensaje: 'Sin descarte' };
    }
    
    // Aquí iría la llamada al endpoint de descarte
    // Por ahora, retornamos null indicando que necesita implementación
    return { minutos: null, cumple: null, mensaje: 'Requiere API de descarte' };
}

// Renderizar la vista de métricas
async function renderMetricasView() {
    console.log('🟢 renderMetricasView() ejecutándose...');
    
    // Esperar a que los tickets estén cargados
    let tickets = window.globalTickets;
    let intentos = 0;
    
    while (!tickets || !Array.isArray(tickets) || tickets.length === 0) {
        if (intentos > 10) {
            console.error('❌ Timeout esperando tickets');
            const tbody = document.getElementById('slaTicketBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color: #ef4444;">Error: No se pudieron cargar los tickets. Actualice la página.<\/td><\/tr>';
            }
            return;
        }
        console.log(`⏳ Esperando tickets... intento ${intentos + 1}`);
        await new Promise(resolve => setTimeout(resolve, 500));
        tickets = window.globalTickets;
        intentos++;
    }
    
    configurarFechasSLA();
    
    const fechaDesde = document.getElementById('slaFechaDesde')?.value;
    const fechaHasta = document.getElementById('slaFechaHasta')?.value;
    
    // Filtrar tickets por fecha
    let ticketsFiltrados = [...tickets];
    
    if (fechaDesde) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fecha = getTicketCreation(t);
            return fecha && fecha.split(' ')[0] >= fechaDesde;
        });
    }
    
    if (fechaHasta) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fecha = getTicketCreation(t);
            return fecha && fecha.split(' ')[0] <= fechaHasta;
        });
    }
    
    // Calcular métricas
    let respuestasCumplen = 0;
    let resolucionesCumplen = 0;
    let totalRespuestas = 0;
    let totalResoluciones = 0;
    let resultados = [];
    
    for (const ticket of ticketsFiltrados) {
        const respuesta = calcularSLARespuesta(ticket);
        const resolucion = calcularSLAResolucion(ticket);
        
        if (respuesta.cumple !== null) {
            totalRespuestas++;
            if (respuesta.cumple) respuestasCumplen++;
        }
        
        if (resolucion.cumple !== null) {
            totalResoluciones++;
            if (resolucion.cumple) resolucionesCumplen++;
        }
        
        resultados.push({ ticket, respuesta, resolucion });
    }
    
    // Actualizar KPIs
    const porcentajeRespuesta = totalRespuestas > 0 ? Math.round((respuestasCumplen / totalRespuestas) * 100) : 0;
    const porcentajeResolucion = totalResoluciones > 0 ? Math.round((resolucionesCumplen / totalResoluciones) * 100) : 0;
    const porcentajeDescarte = 0; // Temporal
    const promedioTotal = Math.round((porcentajeRespuesta + porcentajeResolucion + porcentajeDescarte) / 3);
    
    document.getElementById('slaRespuesta').innerText = `${porcentajeRespuesta}%`;
    document.getElementById('slaResolucion').innerText = `${porcentajeResolucion}%`;
    document.getElementById('slaDescarte').innerText = `--%`;
    document.getElementById('slaPromedio').innerText = `${promedioTotal}%`;
    
    // Renderizar tabla - USANDO LA MISMA ESTRUCTURA QUE LOS OTROS MÓDULOS
    const tbody = document.getElementById('slaTicketBody');
    if (!tbody) return;
    
    if (resultados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No hay tickets en el rango seleccionado<\/td><\/tr>';
        return;
    }
    
    tbody.innerHTML = resultados.map(r => {
        const ticket = r.ticket;
        const respuesta = r.respuesta;
        const resolucion = r.resolucion;
        
        const respuestaText = respuesta.minutos !== null ? `${respuesta.minutos} min` : 'N/A';
        const resolucionText = resolucion.horas !== null ? `${resolucion.horas} h` : 'N/A';
        
        const cumpleSLA = (respuesta.cumple !== false) && (resolucion.cumple !== false);
        const slaBadge = cumpleSLA ? 
            '<span style="background: #22c55e22; color: #22c55e; padding: 4px 10px; border-radius: 20px;">✅ Cumple</span>' : 
            '<span style="background: #ef444422; color: #ef4444; padding: 4px 10px; border-radius: 20px;">❌ No cumple</span>';
        
        let estadoColor = '#94a3b8';
        if (ticket.estado === 'Revisando') estadoColor = '#f59e0b';
        else if (ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado') estadoColor = '#22c55e';
        
        return `
            <tr style="cursor: pointer;" onclick="verDetalle('${escapeHtml(ticket.name)}')">
                <td style="font-family: monospace; color: #60a5fa;">${escapeHtml(ticket.name)}</td>
                <td style="max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(ticket.asunto || 'Sin asunto')}</td>
                <td><span style="color: ${estadoColor};">${escapeHtml(ticket.estado)}</span></td>
                <td>${respuestaText}</td>
                <td>${resolucionText}</td>
                <td>--</td>
                <td>${slaBadge}</td>
            </tr>
        `;
    }).join('');
    
    console.log('✅ renderMetricasView() completado');
}

// Exportar métricas a Excel
function exportarMetricasExcel() {
    // Implementación similar a otras exportaciones
    alert('Función de exportación en desarrollo');
}

// Inicializar eventos de la vista de métricas
function initMetricasView() {
    configurarFechasSLA();
    
    const btnCalcular = document.getElementById('btnCalcularMetricas');
    const btnExportar = document.getElementById('btnExportarMetricas');
    const fechaDesde = document.getElementById('slaFechaDesde');
    const fechaHasta = document.getElementById('slaFechaHasta');
    
    if (btnCalcular) btnCalcular.addEventListener('click', renderMetricasView);
    if (btnExportar) btnExportar.addEventListener('click', exportarMetricasExcel);
    if (fechaDesde) fechaDesde.addEventListener('change', renderMetricasView);
    if (fechaHasta) fechaHasta.addEventListener('change', renderMetricasView);
}

// Llamar a initMetricasView cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    // ... código existente ...
    initMetricasView();
});

// También actualizar cuando se cambia de vista a metricas-view
// Agregar al bloque de navegación existente:
// Cuando se hace clic en 'metricas-view', llamar a renderMetricasView()


// ============================================
// FUNCIONES PARA REPORTE SLA
// ============================================

function renderMetricasView() {
    console.log('🟢 renderMetricasView() ejecutándose...');
    
    let tickets = window.globalTickets;
    if (!tickets || tickets.length === 0) {
        setTimeout(renderMetricasView, 500);
        return;
    }
    
    // Configurar fechas por defecto
    const fechaDesdeInput = document.getElementById('slaFechaDesde');
    const fechaHastaInput = document.getElementById('slaFechaHasta');
    
    if (fechaDesdeInput && !fechaDesdeInput.value) {
        const hace30Dias = new Date();
        hace30Dias.setDate(hace30Dias.getDate() - 30);
        fechaDesdeInput.value = hace30Dias.toISOString().split('T')[0];
    }
    if (fechaHastaInput && !fechaHastaInput.value) {
        const hoy = new Date();
        fechaHastaInput.value = hoy.toISOString().split('T')[0];
    }
    
    const fechaDesde = fechaDesdeInput?.value;
    const fechaHasta = fechaHastaInput?.value;
    
    // Filtrar tickets por fecha
    let ticketsFiltrados = [...tickets];
    
    if (fechaDesde) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fecha = t.creation || t.created_at;
            return fecha && fecha.split(' ')[0] >= fechaDesde;
        });
    }
    if (fechaHasta) {
        ticketsFiltrados = ticketsFiltrados.filter(t => {
            const fecha = t.creation || t.created_at;
            return fecha && fecha.split(' ')[0] <= fechaHasta;
        });
    }
    
    let respuestasCumplen = 0;
    let resolucionesCumplen = 0;
    let totalRespuestas = 0;
    let totalResoluciones = 0;
    let resultados = [];
    
    for (const ticket of ticketsFiltrados) {
        const fechaCreacion = ticket.creation || ticket.created_at;
        const fechaRevisando = ticket.fecha_revisando;
        const fechaResolucion = ticket.fecha_resuelto || ticket.fecha_cierre;
        
        let respuestaText = 'N/A';
        let respuestaCumple = null;
        let resolucionText = 'N/A';
        let resolucionCumple = null;
        
        // CALCULAR RESPUESTA: desde creación hasta fecha_revisando
        if (fechaCreacion && fechaRevisando) {
            const creacion = new Date(fechaCreacion);
            const revisando = new Date(fechaRevisando);
            const diffMinutos = Math.round((revisando - creacion) / (1000 * 60));
            
            if (!isNaN(diffMinutos) && diffMinutos >= 0) {
                respuestaText = `${diffMinutos} min`;
                respuestaCumple = diffMinutos <= 15;
                totalRespuestas++;
                if (respuestaCumple) respuestasCumplen++;
            }
        }
        
        // CALCULAR RESOLUCIÓN: desde creación hasta fecha_resuelto
        if (fechaCreacion && fechaResolucion && (ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado')) {
            const creacion = new Date(fechaCreacion);
            const resuelto = new Date(fechaResolucion);
            const diffHoras = (resuelto - creacion) / (1000 * 60 * 60);
            
            if (!isNaN(diffHoras) && diffHoras >= 0) {
                resolucionText = `${diffHoras.toFixed(2)} h`;
                resolucionCumple = diffHoras <= 72;
                totalResoluciones++;
                if (resolucionCumple) resolucionesCumplen++;
            }
        }
        
        resultados.push({ ticket, respuestaText, respuestaCumple, resolucionText, resolucionCumple });
    }
    
    // Calcular porcentajes
    const porcentajeRespuesta = totalRespuestas > 0 ? Math.round((respuestasCumplen / totalRespuestas) * 100) : 0;
    const porcentajeResolucion = totalResoluciones > 0 ? Math.round((resolucionesCumplen / totalResoluciones) * 100) : 0;
    const promedioTotal = totalRespuestas > 0 || totalResoluciones > 0 ? Math.round((porcentajeRespuesta + porcentajeResolucion) / 2) : 0;
    
    // Actualizar KPIs
    const slaRespuesta = document.getElementById('slaRespuesta');
    const slaResolucion = document.getElementById('slaResolucion');
    const slaPromedio = document.getElementById('slaPromedio');
    
    if (slaRespuesta) slaRespuesta.innerText = `${porcentajeRespuesta}%`;
    if (slaResolucion) slaResolucion.innerText = `${porcentajeResolucion}%`;
    if (slaPromedio) slaPromedio.innerText = `${promedioTotal}%`;

    // Renderizar nueva tabla de escalamiento
    if (typeof renderEscalamientoTable === 'function') {
        renderEscalamientoTable();
    }
    
    // Renderizar tabla
    const tbody = document.getElementById('slaTicketBody');
    if (!tbody) return;
    
    if (resultados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:40px;">No hay tickets en el rango seleccionado<\/td><\/tr>';
        return;
    }
    
    tbody.innerHTML = resultados.map(r => {
        const t = r.ticket;
        const slaBadge = (r.respuestaCumple !== false && r.resolucionCumple !== false) ? 
            '<span style="color:#22c55e;">✅ Cumple</span>' : 
            '<span style="color:#ef4444;">❌ No cumple</span>';
        
        let estadoColor = '#94a3b8';
        if (t.estado === 'Revisando') estadoColor = '#f59e0b';
        else if (t.estado === 'Resuelto' || t.estado === 'Cerrado') estadoColor = '#22c55e';
        
        let asunto = t.asunto || 'Sin asunto';
        if (asunto.length > 60) asunto = asunto.substring(0, 57) + '...';
        
        return `
            <tr onclick="verDetalle('${t.name}')" style="cursor: pointer;">
                <td style="font-family: monospace; padding: 10px;">${t.name}<\/td>
                <td style="padding: 10px; max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(t.asunto || 'Sin asunto')}">${escapeHtml(asunto)}<\/td>
                <td style="padding: 10px; color: ${estadoColor};">${t.estado}<\/td>
                <td style="padding: 10px;">${r.respuestaText}<\/td>
                <td style="padding: 10px;">${r.resolucionText}<\/td>
                <td style="padding: 10px;" class="celda-descarte" data-ticket="${t.name}">
                    <i class="fa-solid fa-spinner fa-spin"></i> Cargando...
                <\/td>
                <td style="padding: 10px;">${slaBadge}<\/td>
              </tr>
        `;
    }).join('');
    
    // ============================================
    // 🆕 CARGAR TIEMPOS DE DESCARTE (AGREGAR ESTO)
    // ============================================
    // Dentro de renderMetricasView() - Carga asíncrona de tiempos de descarte
    (async function cargarTiemposDescarte() {
        const celdasDescarte = document.querySelectorAll('.celda-descarte');
        
        for (const celda of celdasDescarte) {
            const ticketId = celda.getAttribute('data-ticket');
            if (!ticketId) continue;
            
            try {
                const response = await fetch(`/api/tiempo-descarte/${encodeURIComponent(ticketId)}`);
                const data = await response.json();
                
                if (data.success && data.tiempoFormateado) {
                    celda.innerHTML = data.tiempoFormateado;
                    if (data.minutos && data.minutos < 120) {
                        celda.style.color = '#22c55e';  // Verde si cumple SLA (< 2h)
                    } else if (data.minutos && data.minutos >= 120) {
                        celda.style.color = '#f59e0b';  // Naranja si excede
                    }
                } else {
                    celda.innerHTML = data.tiempoFormateado || 'Sin descarte';
                }
            } catch (e) {
                console.error(`Error cargando descarte para ${ticketId}:`, e);
                celda.innerHTML = 'Error';
            }
        }
    })();
    
    console.log('✅ renderMetricasView completado - Respuestas:', totalRespuestas, 'Resoluciones:', totalResoluciones);
}

function initMetricasView() {
    console.log('🟢 initMetricasView() ejecutándose...');
    
    // Configurar fechas por defecto
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hoy.getDate() - 30);
    
    const fechaDesde = document.getElementById('slaFechaDesde');
    const fechaHasta = document.getElementById('slaFechaHasta');
    
    if (fechaDesde && !fechaDesde.value) {
        fechaDesde.value = hace30Dias.toISOString().split('T')[0];
    }
    if (fechaHasta && !fechaHasta.value) {
        fechaHasta.value = hoy.toISOString().split('T')[0];
    }
    
    // Eventos
    const btnCalcular = document.getElementById('btnCalcularMetricas');
    const btnExportar = document.getElementById('btnExportarMetricas');
    
    if (btnCalcular) {
        btnCalcular.addEventListener('click', () => {
            console.log('📊 Calcular métricas clickeado');
            renderMetricasView();
        });
    }
    
    if (btnExportar) {
        btnExportar.addEventListener('click', () => {
            alert('Función de exportación en desarrollo');
        });
    }
    
    if (fechaDesde) fechaDesde.addEventListener('change', renderMetricasView);
    if (fechaHasta) fechaHasta.addEventListener('change', renderMetricasView);
    
    // Renderizar al inicio si la vista está visible
    if (document.getElementById('metricas-view') && document.getElementById('metricas-view').style.display !== 'none') {
        renderMetricasView();
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    initMetricasView();
});

// También renderizar cuando se hace clic en el sidebar
const originalNavClick = document.querySelectorAll('.sidebar-nav .nav-item');
document.querySelectorAll('.sidebar-nav .nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('data-target');
        if (targetId === 'metricas-view') {
            setTimeout(() => {
                renderMetricasView();
            }, 300);
        }
        if (targetId === 'soporte-remoto-view') {
            setTimeout(() => { if (typeof initSoporteRemoto === 'function') initSoporteRemoto(); }, 300);
        }
        if (targetId === 'clasificacion-ia-view') {
            setTimeout(() => { if (typeof initClasificacionIA === 'function') initClasificacionIA(); }, 300);
        }
    });
});

// ============================================
// MÉTRICAS OPERATIVAS (INCORPORADO)
// ============================================

(function() {
    let lastData = { recibidas: [], resueltas: [], escaladas: [], pendientes: [] };

    function initMetricasOperativas() {
        const fechaDesdeInput = document.getElementById('opFechaDesde');
        const fechaHastaInput = document.getElementById('opFechaHasta');
        const btnAplicar = document.getElementById('btnAplicarMetricasOp');
        const btnBorrar = document.getElementById('btnBorrarMetricasOp');
        const btnExportar = document.getElementById('btnExportarMetricasOp');

        if (fechaDesdeInput && fechaHastaInput) {
            if (!fechaDesdeInput.value) fechaDesdeInput.value = '2026-05-01';
            if (!fechaHastaInput.value) {
                const hoy = new Date();
                fechaHastaInput.value = hoy.toISOString().split('T')[0];
            }
        }

        if (btnAplicar) btnAplicar.addEventListener('click', () => renderMetricasOperativas(true));
        if (btnBorrar) btnBorrar.addEventListener('click', () => {
            fechaDesdeInput.value = '2026-05-01';
            const hoy = new Date();
            fechaHastaInput.value = hoy.toISOString().split('T')[0];
            renderMetricasOperativas(true);
        });

        if (btnExportar) btnExportar.addEventListener('click', exportarMetricasOperativasExcel);

        let intentos = 0;
        const checkData = setInterval(() => {
            if (window.globalTickets && window.globalTickets.length > 0) {
                renderMetricasOperativas();
                clearInterval(checkData);
            }
            if (++intentos > 20) clearInterval(checkData);
        }, 500);
    }

    function renderMetricasOperativas(soloFiltrables = false) {
        // CORRECCIÓN: Validar visibilidad
        const view = document.getElementById('metricas-view');
        if (!view || view.style.display === 'none') return;
        
        const tickets = window.globalTickets;
        if (!tickets || tickets.length === 0) return;

        const fechaDesde = document.getElementById('opFechaDesde')?.value;
        const fechaHasta = document.getElementById('opFechaHasta')?.value;
        if (!fechaDesde || !fechaHasta) return;
        
        // 1. TOTAL RECIBIDAS
        const recibidas = tickets.filter(t => {
            const f = t.creation || t.created_at || t.fecha_creacion;
            if (!f) return false;
            const d = f.split(' ')[0];
            return d >= fechaDesde && d <= fechaHasta;
        });
        lastData.recibidas = recibidas;
        document.getElementById('countRecibidas').innerText = recibidas.length;
        renderSmallTable('tbodyRecibidas', recibidas);

        // 2. TOTAL RESUELTAS
        const resueltas = tickets.filter(t => {
            const f = t.fecha_resuelto || t.fecha_cierre || t.closed_at || t.resolved_at;
            if (!f) return false;
            const d = f.split(' ')[0];
            return d >= fechaDesde && d <= fechaHasta && (t.estado === 'Resuelto' || t.estado === 'Cerrado');
        });
        lastData.resueltas = resueltas;
        document.getElementById('countResueltas').innerText = resueltas.length;
        renderSmallTable('tbodyResueltas', resueltas);

        if (!soloFiltrables) {
            // 3. ESCALADAS
            const escaladas = tickets.filter(t => {
                const gestor = getGestorValue(t);
                const tieneTarea = t.codigo_tarea && t.codigo_tarea.toString().trim() !== '';
                return gestor && tieneTarea;
            });
            lastData.escaladas = escaladas;
            document.getElementById('countEscaladas').innerText = escaladas.length;
            renderSmallTable('tbodyEscaladas', escaladas);

            // 4. PENDIENTES CIERRE
            const pendientes = tickets.filter(t => {
                const est = (t.estado || "").toLowerCase();
                return est.includes('pendiente de confirmacion') || est.includes('pendiente de confirmación');
            });
            lastData.pendientes = pendientes;
            document.getElementById('countPendientes').innerText = pendientes.length;
            renderSmallTable('tbodyPendientes', pendientes);
        }
    }

    function renderSmallTable(tbodyId, data) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="2" style="text-align:center; padding:15px; color:#64748b;">No hay incidencias</td></tr>';
            return;
        }
        tbody.innerHTML = data.slice(0, 100).map(t => `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;" onclick="verDetalle('${t.name}')">
                <td style="padding: 10px; color: #60a5fa; font-weight: bold; width: 100px;">${t.name}</td>
                <td style="padding: 10px; color: #e2e8f0; max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(t.asunto || '')}">
                    ${escapeHtml(t.asunto || 'Sin asunto')}
                </td>
            </tr>
        `).join('');
    }

    function exportarMetricasOperativasExcel() {
        const hoy = new Date();
        const fechaArchivo = hoy.toISOString().split('T')[0].replace(/-/g, '');
        const nombreArchivo = `Reporte_Metricas_Operativas_${fechaArchivo}.xls`;

        const formatDate = (dateStr) => {
            if (!dateStr) return '-';
            const parts = dateStr.split(' ')[0].split('-');
            if (parts.length !== 3) return dateStr;
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        };

        const createTableHtml = (titulo, data, color) => {
            let html = `
                <table border="1">
                    <tr><td colspan="4" style="background-color: ${color}; color: white; font-weight: bold; font-size: 14pt; padding: 10px;">${titulo}</td></tr>
                    <tr style="background-color: #1e293b; color: white; font-weight: bold;">
                        <th style="padding: 5px;">ID Ticket</th>
                        <th style="padding: 5px;">Asunto</th>
                        <th style="padding: 5px;">Fecha</th>
                        <th style="padding: 5px;">Estado</th>
                    </tr>`;

            if (data.length === 0) {
                html += `<tr><td colspan="4" style="text-align: center; padding: 10px;">Sin datos</td></tr>`;
            } else {
                data.forEach((t, i) => {
                    const bgColor = i % 2 === 0 ? '#ffffff' : '#f1f5f9';
                    const fecha = t.creation || t.created_at || t.fecha_creacion;
                    html += `
                        <tr style="background-color: ${bgColor};">
                            <td style="padding: 5px;">${t.name}</td>
                            <td style="padding: 5px;">${escapeHtml(t.asunto || 'Sin asunto')}</td>
                            <td style="padding: 5px; mso-number-format:'Short Date';">${formatDate(fecha)}</td>
                            <td style="padding: 5px;">${t.estado}</td>
                        </tr>`;
                });
            }
            html += `</table><br><br>`;
            return html;
        };

        let excelHtml = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="UTF-8">
                <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
                <x:Name>Métricas Operativas</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
            </head>
            <body>
                ${createTableHtml('TOTAL RECIBIDAS', lastData.recibidas, '#3b82f6')}
                ${createTableHtml('TOTAL RESUELTAS', lastData.resueltas, '#22c55e')}
                ${createTableHtml('TICKETS ESCALADOS', lastData.escaladas, '#f59e0b')}
                ${createTableHtml('PENDIENTES DE CIERRE', lastData.pendientes, '#8b5cf6')}
            </body>
            </html>`;

        const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        URL.revokeObjectURL(url);
    }

    function getGestorValue(t) {
        if (t.gestor && t.gestor.trim()) return t.gestor.trim();
        if (t.asignado_a && t.asignado_a.trim()) return t.asignado_a.trim();
        if (t._assign) {
            if (typeof t._assign === 'string') {
                if (t._assign.startsWith('[')) {
                    try {
                        let parsed = JSON.parse(t._assign);
                        if (parsed[0]) return parsed[0];
                    } catch(e) {}
                }
                return t._assign;
            }
            if (Array.isArray(t._assign) && t._assign[0]) return t._assign[0];
        }
        return null;
    }

    window.renderMetricasOperativas = renderMetricasOperativas;
    document.addEventListener('DOMContentLoaded', initMetricasOperativas);
})();

// ============================================
// ESTADOS DE INCIDENCIAS (INCORPORADO)
// ============================================

(function() {
    let lastCounts = {};

    function initEstadosIncidencias() {
        const fechaDesdeInput = document.getElementById('stFechaDesde');
        const fechaHastaInput = document.getElementById('stFechaHasta');
        const btnAplicar = document.getElementById('btnAplicarEstados');
        const btnBorrar = document.getElementById('btnBorrarEstados');
        const btnExportar = document.getElementById('btnExportarEstados');

        if (fechaDesdeInput && fechaHastaInput) {
            // Fecha por defecto: Desde = 01/05/2026, Hasta = hoy
            if (!fechaDesdeInput.value) fechaDesdeInput.value = '2026-05-01';
            if (!fechaHastaInput.value) {
                const hoy = new Date();
                fechaHastaInput.value = hoy.toISOString().split('T')[0];
            }
        }

        if (btnAplicar) btnAplicar.addEventListener('click', renderEstadosIncidencias);
        if (btnBorrar) btnBorrar.addEventListener('click', () => {
            fechaDesdeInput.value = '2026-05-01';
            const hoy = new Date();
            fechaHastaInput.value = hoy.toISOString().split('T')[0];
            renderEstadosIncidencias();
        });

        if (btnExportar) btnExportar.addEventListener('click', exportarEstadosExcel);

        // Carga automática inicial
        let intentos = 0;
        const checkData = setInterval(() => {
            if (window.globalTickets && window.globalTickets.length > 0) {
                renderEstadosIncidencias();
                clearInterval(checkData);
            }
            if (++intentos > 20) clearInterval(checkData);
        }, 600);
    }

    function renderEstadosIncidencias() {
        console.log('📊 Renderizando Tabla de Estados de Incidencias');
        const tickets = window.globalTickets;
        if (!tickets || tickets.length === 0) return;

        const fechaDesde = document.getElementById('stFechaDesde')?.value;
        const fechaHasta = document.getElementById('stFechaHasta')?.value;
        if (!fechaDesde || !fechaHasta) return;

        // Filtrar tickets por rango de fecha de creación
        const ticketsFiltrados = tickets.filter(t => {
            const fechaCreacion = t.creation || t.created_at || t.fecha_creacion;
            if (!fechaCreacion) return false;
            
            const fechaStr = fechaCreacion.split(' ')[0]; // Obtener YYYY-MM-DD
            return fechaStr >= fechaDesde && fechaStr <= fechaHasta;
        });

        const counts = {
            'Abierto': 0,
            'Revisando': 0,
            'Pendiente de Informacion': 0,
            'Pendiente de Confirmacion': 0,
            'Rechazado': 0,
            'Resuelto': 0,
            'Cerrado': 0
        };

        ticketsFiltrados.forEach(t => {
            let est = t.estado || "";
            // Normalizar estados con tildes
            if (est === 'Pendiente de Información') est = 'Pendiente de Informacion';
            if (est === 'Pendiente de Confirmación') est = 'Pendiente de Confirmacion';
            
            if (counts.hasOwnProperty(est)) {
                counts[est]++;
            }
        });

        lastCounts = counts;

        // Actualizar UI
        document.getElementById('stAbierto').innerText = counts['Abierto'];
        document.getElementById('stRevisando').innerText = counts['Revisando'];
        document.getElementById('stPendInfo').innerText = counts['Pendiente de Informacion'];
        document.getElementById('stPendConf').innerText = counts['Pendiente de Confirmacion'];
        document.getElementById('stRechazado').innerText = counts['Rechazado'];
        document.getElementById('stResuelto').innerText = counts['Resuelto'];
        document.getElementById('stCerrado').innerText = counts['Cerrado'];
    }

    function exportarEstadosExcel() {
        const hoy = new Date();
        const fechaArchivo = hoy.toISOString().split('T')[0].replace(/-/g, '');
        const nombreArchivo = `Reporte_Estados_${fechaArchivo}.xls`;

        let excelHtml = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="UTF-8">
                <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
                <x:Name>Estados de Incidencias</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
            </head>
            <body>
                <table border="1">
                    <tr><td colspan="7" style="background-color: #1e293b; color: white; font-weight: bold; font-size: 14pt; padding: 10px; text-align: center;">REPORTE DE ESTADOS DE INCIDENCIAS</td></tr>
                    <tr style="background-color: #3b82f6; color: white; font-weight: bold; text-align: center;">
                        <th style="padding: 10px; width: 100px;">Abierto</th>
                        <th style="padding: 10px; width: 100px;">Revisando</th>
                        <th style="padding: 10px; width: 120px;">Pendiente Info</th>
                        <th style="padding: 10px; width: 150px;">Pendiente Confirmación</th>
                        <th style="padding: 10px; width: 100px;">Rechazado</th>
                        <th style="padding: 10px; width: 100px;">Resuelto</th>
                        <th style="padding: 10px; width: 100px;">Cerrado</th>
                    </tr>
                    <tr style="text-align: center; font-size: 12pt;">
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Abierto'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Revisando'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Pendiente de Informacion'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Pendiente de Confirmacion'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Rechazado'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Resuelto'] || 0}</td>
                        <td style="padding: 15px; background-color: #f8fafc;">${lastCounts['Cerrado'] || 0}</td>
                    </tr>
                </table>
            </body>
            </html>`;

        const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        URL.revokeObjectURL(url);
    }

    window.renderEstadosIncidencias = renderEstadosIncidencias;
    document.addEventListener('DOMContentLoaded', initEstadosIncidencias);
})();

// ============================================
// PRODUCTIVIDAD DE EQUIPO
// ============================================

(function() {
    let productivityData = [];

    function initProductividadEquipo() {
        const fechaDesdeInput = document.getElementById('prodFechaDesde');
        const fechaHastaInput = document.getElementById('prodFechaHasta');
        const btnAplicar = document.getElementById('btnAplicarProd');
        const btnBorrar = document.getElementById('btnBorrarProd');
        const btnExportar = document.getElementById('btnExportarProd');

        if (fechaDesdeInput && fechaHastaInput) {
            if (!fechaDesdeInput.value) fechaDesdeInput.value = '2026-05-01';
            if (!fechaHastaInput.value) {
                const hoy = new Date();
                fechaHastaInput.value = hoy.toISOString().split('T')[0];
            }
        }

        if (btnAplicar) btnAplicar.addEventListener('click', () => renderProductividad());
        if (btnBorrar) btnBorrar.addEventListener('click', () => {
            fechaDesdeInput.value = '2026-05-01';
            const hoy = new Date();
            fechaHastaInput.value = hoy.toISOString().split('T')[0];
            renderProductividad();
        });

        if (btnExportar) btnExportar.addEventListener('click', exportarProductividadExcel);

        // Renderizar cuando los datos globales estén listos
        let intentos = 0;
        const checkData = setInterval(() => {
            if (window.globalTickets && window.globalTickets.length > 0 && typeof supportStaff !== 'undefined') {
                renderProductividad();
                if (typeof renderCalidadTable === 'function') renderCalidadTable(); // <--- LLAMAR AQUÍ
                clearInterval(checkData);
            }
            if (++intentos > 20) clearInterval(checkData);
        }, 500);
    }

    function renderProductividad() {
        const tickets = window.globalTickets;
        const staff = (typeof supportStaff !== 'undefined') ? supportStaff : [];
        
        if (!tickets || staff.length === 0) return;

        // REUTILIZAR: getERPEpochTime de js/grafico-nuevo.js para consistencia total
        if (typeof getERPEpochTime !== 'function') {
            console.error('❌ Función getERPEpochTime no encontrada. Asegúrate de que js/grafico-nuevo.js esté cargado.');
            return;
        }

        const fechaDesdeVal = document.getElementById('prodFechaDesde')?.value;
        const fechaHastaVal = document.getElementById('prodFechaHasta')?.value;
        if (!fechaDesdeVal || !fechaHastaVal) return;

        const timeFrom = getERPEpochTime(fechaDesdeVal + ' 00:00:00');
        const timeTo = getERPEpochTime(fechaHastaVal + ' 23:59:59.999');

        const TIEMPO_OBJETIVO = 2; // 2 horas
        productivityData = [];
        let totalIncidencias = 0;
        let totalHoras = 0;

        staff.forEach(person => {
            const expectedOwner = (person.owner || '').toLowerCase().trim();
            const personNombre = (person.nombre || '').toLowerCase().trim();

            // REUTILIZAR: getTicketAssignedEmails y isResolvedState
            const ticketsPersona = tickets.filter(t => {
                // 1. Filtro de Fecha (usando lógica del ERP)
                const created = typeof getTicketCreationDate === 'function' ? getTicketCreationDate(t) : getERPEpochTime(t.creation || t.created_at);
                if (!created || created < timeFrom || created > timeTo) return false;
                
                // 2. Filtro de Asignación (usando la lógica ROBUSTA existente)
                const assignedEmails = (typeof getTicketAssignedEmails === 'function') ? getTicketAssignedEmails(t) : [];
                const esDePersona = assignedEmails.some(e => {
                    const eLow = e.toLowerCase().trim();
                    return eLow === expectedOwner || eLow.includes(personNombre);
                });
                
                return esDePersona;
            });

            // Solo contar los resueltos para las métricas de la tabla
            const resueltosPersona = ticketsPersona.filter(t => {
                if (typeof isResolvedState === 'function') return isResolvedState(t.estado);
                const s = (t.estado || '').toLowerCase().trim();
                return s === 'resuelto' || s === 'cerrado';
            });

            let sumaHoras = 0;
            let resueltosConTiempo = 0;

            resueltosPersona.forEach(t => {
                // REUTILIZAR: calculateTicketSLA para obtener el tiempo exacto
                if (typeof calculateTicketSLA === 'function') {
                    const sla = calculateTicketSLA(t);
                    if (sla && sla.resultado === 'Resuelto' && sla.tiempoTranscurridoHrs > 0) {
                        sumaHoras += sla.tiempoTranscurridoHrs;
                        resueltosConTiempo++;
                    }
                } else {
                    // Fallback si no está la función (no debería pasar)
                    const fInicio = t.fecha_revisando || t.opening_date || t.creation;
                    const fFin = t.fecha_resuelto || t.fecha_cierre;
                    if (fInicio && fFin) {
                        const diff = (new Date(fFin) - new Date(fInicio)) / (1000 * 60 * 60);
                        if (!isNaN(diff) && diff >= 0) {
                            sumaHoras += diff;
                            resueltosConTiempo++;
                        }
                    }
                }
            });

            const cantResueltos = resueltosPersona.length;
            const promedio = resueltosConTiempo > 0 ? sumaHoras / resueltosConTiempo : 0;
            
            let porcentaje = "N/A";
            let colorHex = "";
            
            if (promedio > 0) {
                const pVal = (TIEMPO_OBJETIVO / promedio) * 100;
                porcentaje = Math.round(pVal) + "%";
                
                if (pVal >= 100) colorHex = "#22c55e"; // Verde
                else if (pVal >= 80) colorHex = "#f59e0b"; // Amarillo
                else colorHex = "#ef4444"; // Rojo
            } else if (cantResueltos === 0) {
                porcentaje = "0%";
                colorHex = "#ef4444";
            }

            productivityData.push({
                nombre: person.nombre,
                resueltas: cantResueltos,
                promedio: promedio.toFixed(2),
                porcentaje: porcentaje,
                color: colorHex
            });

            totalIncidencias += cantResueltos;
            totalHoras += sumaHoras;
        });

        // Ordenar por mayor % de cumplimiento
        productivityData.sort((a, b) => {
            if (a.porcentaje === "N/A") return 1;
            if (b.porcentaje === "N/A") return -1;
            return parseInt(b.porcentaje) - parseInt(a.porcentaje);
        });

        const tbody = document.getElementById('tbodyProductividad');
        if (tbody) {
            tbody.innerHTML = productivityData.map(d => `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <td style="padding: 12px; color: #fff;">${d.nombre}</td>
                    <td style="padding: 12px; text-align: center; color: #cbd5e1;">${d.resueltas}</td>
                    <td style="padding: 12px; text-align: center; color: #cbd5e1;">${d.promedio}</td>
                    <td style="padding: 12px; text-align: center; font-weight: bold; color: ${d.color || '#94a3b8'};">${d.porcentaje}</td>
                </tr>
            `).join('');
        }

        const tfoot = document.getElementById('tfootProductividad');
        if (tfoot) {
            const promPonderado = totalIncidencias > 0 ? (totalHoras / totalIncidencias).toFixed(2) : "0.00";
            tfoot.innerHTML = `
                <tr style="background: rgba(255,255,255,0.05); font-weight: bold;">
                    <td style="padding: 12px; color: #fff;">TOTAL</td>
                    <td style="padding: 12px; text-align: center; color: #fff;">${totalIncidencias}</td>
                    <td style="padding: 12px; text-align: center; color: #fff;">${promPonderado}</td>
                    <td style="padding: 12px; text-align: center; color: #fff;">100%</td>
                </tr>
            `;
        }
    }

    function exportarProductividadExcel() {
        const hoy = new Date();
        const fechaArchivo = hoy.toISOString().split('T')[0].replace(/-/g, '');
        const nombreArchivo = `Reporte_Productividad_${fechaArchivo}.xls`;

        let rowsHtml = productivityData.map((d, i) => {
            const bgColor = i % 2 === 0 ? '#ffffff' : '#f8fafc';
            return `
                <tr style="background-color: ${bgColor};">
                    <td style="padding: 5px; border: 1px solid #e2e8f0;">${d.nombre}</td>
                    <td style="padding: 5px; border: 1px solid #e2e8f0; text-align: center;">${d.resueltas}</td>
                    <td style="padding: 5px; border: 1px solid #e2e8f0; text-align: center;">${d.promedio}</td>
                    <td style="padding: 5px; border: 1px solid #e2e8f0; text-align: center; font-weight: bold; color: ${d.color};">${d.porcentaje}</td>
                </tr>`;
        }).join('');

        const totalIncidencias = productivityData.reduce((acc, d) => acc + d.resueltas, 0);
        const totalPromedio = productivityData.length > 0 ? (productivityData.reduce((acc, d) => acc + parseFloat(d.promedio) * d.resueltas, 0) / (totalIncidencias || 1)).toFixed(2) : "0.00";

        let excelHtml = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="UTF-8"></head>
            <body>
                <table border="1">
                    <tr><td colspan="4" style="background-color: #1e293b; color: white; font-weight: bold; font-size: 14pt; padding: 10px; text-align: center;">REPORTE DE PRODUCTIVIDAD DE EQUIPO</td></tr>
                    <tr><td colspan="4" style="text-align: center;">Rango: ${document.getElementById('prodFechaDesde')?.value} al ${document.getElementById('prodFechaHasta')?.value}</td></tr>
                    <tr style="background-color: #3b82f6; color: white; font-weight: bold; text-align: center;">
                        <th style="padding: 10px; width: 250px;">Personal</th>
                        <th style="padding: 10px; width: 150px;">Incidencias Resueltas</th>
                        <th style="padding: 10px; width: 180px;">Tiempo Promedio (horas)</th>
                        <th style="padding: 10px; width: 200px;">% Cumplimiento (Meta 2h)</th>
                    </tr>
                    ${rowsHtml}
                    <tr style="background-color: #f1f5f9; font-weight: bold; text-align: center;">
                        <td style="padding: 10px; border: 1px solid #cbd5e1;">TOTAL</td>
                        <td style="padding: 10px; border: 1px solid #cbd5e1;">${totalIncidencias}</td>
                        <td style="padding: 10px; border: 1px solid #cbd5e1;">${totalPromedio}</td>
                        <td style="padding: 10px; border: 1px solid #cbd5e1;">100%</td>
                    </tr>
                </table>
            </body>
            </html>`;

        const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        URL.revokeObjectURL(url);
    }

    document.addEventListener('DOMContentLoaded', initProductividadEquipo);
})();

// ============================================
// ESCALAMIENTO A DESARROLLO
// ============================================

(function() {
    let escalationMetrics = { total: 0, correctos: 0, apoyados: 0, porcentaje: "0%" };

    function initEscalamientoDesarrollo() {
        const fechaDesdeInput = document.getElementById('escFechaDesde');
        const fechaHastaInput = document.getElementById('escFechaHasta');
        const btnAplicar = document.getElementById('btnAplicarEsc');
        const btnBorrar = document.getElementById('btnBorrarEsc');
        const btnExportar = document.getElementById('btnExportarEsc');

        if (fechaDesdeInput && fechaHastaInput) {
            if (!fechaDesdeInput.value) fechaDesdeInput.value = '2026-05-01';
            if (!fechaHastaInput.value) {
                const hoy = new Date();
                fechaHastaInput.value = hoy.toISOString().split('T')[0];
            }
        }

        if (btnAplicar) btnAplicar.addEventListener('click', () => renderEscalamiento());
        if (btnBorrar) btnBorrar.addEventListener('click', () => {
            fechaDesdeInput.value = '2026-05-01';
            const hoy = new Date();
            fechaHastaInput.value = hoy.toISOString().split('T')[0];
            renderEscalamiento();
        });

        if (btnExportar) btnExportar.addEventListener('click', exportarEscalamientoExcel);

        let intentos = 0;
        const checkData = setInterval(() => {
            if (window.globalTickets && window.globalTickets.length > 0) {
                renderEscalamiento();
                clearInterval(checkData);
            }
            if (++intentos > 20) clearInterval(checkData);
        }, 1200);
    }

    function renderEscalamiento() {
        // CORRECCIÓN: Validar visibilidad
        const view = document.getElementById('metricas-view');
        if (!view || view.style.display === 'none') return;
        
        const tickets = window.globalTickets;
        if (!tickets) return;

        const fechaDesde = document.getElementById('escFechaDesde')?.value;
        const fechaHasta = document.getElementById('escFechaHasta')?.value;
        if (!fechaDesde || !fechaHasta) return;

        // Filtrar tickets por fecha de creación (creation o created_at)
        const filtered = tickets.filter(t => {
            const f = t.creation || t.created_at || t.fecha_creacion;
            if (!f) return false;
            const d = f.split(' ')[0];
            return d >= fechaDesde && d <= fechaHasta;
        });

        let total = 0;
        let correctos = 0;
        let apoyados = 0;

        filtered.forEach(t => {
            // "asignado_a" NO es nulo (incluimos alias comunes del ERP)
            const asignado = t.asignado_a || t.gestor || (t._assign && t._assign !== "[]" && t._assign !== "");
            if (asignado) {
                total++;
                // "tarea" NO es vacía (usamos codigo_tarea que es el estándar del proyecto)
                const tieneTarea = t.codigo_tarea && String(t.codigo_tarea).trim() !== "";
                if (tieneTarea) {
                    correctos++;
                } else {
                    apoyados++;
                }
            }
        });

        const porcentaje = total > 0 ? Math.round((correctos / total) * 100) + "%" : "0%";

        escalationMetrics = { total, correctos, apoyados, porcentaje };

        const valTotal = document.getElementById('valTotalEscalados');
        const valCorr = document.getElementById('valCorrectos');
        const valApoy = document.getElementById('valApoyados');
        const valPorc = document.getElementById('valPorcCorrectos');

        if (valTotal) valTotal.innerText = total;
        if (valCorr) valCorr.innerText = correctos;
        if (valApoy) valApoy.innerText = apoyados;
        if (valPorc) valPorc.innerText = porcentaje;
    }

    function exportarEscalamientoExcel() {
        const hoy = new Date();
        const fechaArchivo = hoy.toISOString().split('T')[0].replace(/-/g, '');
        const nombreArchivo = `Reporte_Escalamiento_${fechaArchivo}.xls`;

        let excelHtml = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="UTF-8"></head>
            <body>
                <table border="1">
                    <tr><td colspan="4" style="background-color: #1e293b; color: white; font-weight: bold; font-size: 14pt; padding: 10px; text-align: center;">REPORTE DE ESCALAMIENTO A DESARROLLO</td></tr>
                    <tr><td colspan="4" style="text-align: center;">Rango: ${document.getElementById('escFechaDesde')?.value} al ${document.getElementById('escFechaHasta')?.value}</td></tr>
                    <tr style="text-align: center; font-weight: bold;">
                        <td style="background-color: #C6EFCE; color: #006100; padding: 15px; width: 200px;">Total Escalados</td>
                        <td style="background-color: #BDD7EE; color: #1f4e78; padding: 15px; width: 200px;">Correctos</td>
                        <td style="background-color: #FFEB9C; color: #9c6500; padding: 15px; width: 200px;">Apoyados</td>
                        <td style="background-color: #FCE4D6; color: #843c0c; padding: 15px; width: 200px;">% Correctos</td>
                    </tr>
                    <tr style="text-align: center; font-size: 14pt; font-weight: bold;">
                        <td style="background-color: #C6EFCE; color: #000;">${escalationMetrics.total}</td>
                        <td style="background-color: #BDD7EE; color: #000;">${escalationMetrics.correctos}</td>
                        <td style="background-color: #FFEB9C; color: #000;">${escalationMetrics.apoyados}</td>
                        <td style="background-color: #FCE4D6; color: #000;">${escalationMetrics.porcentaje}</td>
                    </tr>
                </table>
            </body>
            </html>`;

        const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        URL.revokeObjectURL(url);
    }

    window.renderEscalamiento = renderEscalamiento;
    document.addEventListener('DOMContentLoaded', initEscalamientoDesarrollo);
})();
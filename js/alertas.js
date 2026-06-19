(function() {
    // ============================================
    // COLA DE SONIDOS (reproduce uno tras otro)
    // ============================================
    const colaSrc = [];
    let reproduciendo = false;
    let tiempoEspera = null;
    const audioPlayer = new Audio();
    audioPlayer.volume = 1.0;

    function limpiarEspera() { if (tiempoEspera) { clearTimeout(tiempoEspera); tiempoEspera = null; } }

    function avanzarCola() {
        limpiarEspera();
        reproduciendo = false;
        if (colaSrc.length > 0) reproducirSiguiente();
    }

    function reproducirSiguiente() {
        if (reproduciendo || colaSrc.length === 0) return;
        reproduciendo = true;
        const src = colaSrc.shift();
        audioPlayer.src = src;
        audioPlayer.currentTime = 0;
        tiempoEspera = setTimeout(() => {
            reproduciendo = false;
            if (colaSrc.length > 0) reproducirSiguiente();
        }, 10000);
        audioPlayer.play().catch(() => {
            limpiarEspera();
            reproduciendo = false;
            if (colaSrc.length > 0) setTimeout(reproducirSiguiente, 1000);
        });
    }

    audioPlayer.addEventListener('ended', avanzarCola);
    audioPlayer.addEventListener('error', avanzarCola);

    function encolarSonido(src) {
        if (!src) return;
        colaSrc.push(src);
        if (!reproduciendo) reproducirSiguiente();
    }

    window.__encolarSonido = encolarSonido;

    // ============================================
    // VARIABLES
    // ============================================
    let ticketsVistos = new Set();
    try {
        const saved = localStorage.getItem('ticketsVistos');
        if (saved) JSON.parse(saved).forEach(id => ticketsVistos.add(id));
    } catch(e) {}
    function guardarTicketsVistos() {
        try { localStorage.setItem('ticketsVistos', JSON.stringify(Array.from(ticketsVistos))); } catch(e) {}
    }
    let ticketsAbiertosPendientes = new Set();
    let ticketsConfirmadosPendientes = new Set();
    let ticketsNoConfirmados = new Set();
    let estadoConfirmacionPrevio = {};
    let recordatorioInterval = null;
    let sincronizado = false;
    let socket = null;

    // ============================================
    // SONIDOS (precargados automáticamente)
    // ============================================
    let audioNuevoTicket = null;
    let audioRecordatorio = null;
    let audioNoConfirma = null;
    let audioConfirma = null;
    
    // Precargar sonidos al inicio (sin reproducción)
    function precargarSonidos() {
        try {
            audioNuevoTicket = new Audio('/sonidos/sonito_alerta_nueva_incidencia.mp3');
            audioNuevoTicket.preload = 'auto';
            audioNuevoTicket.load();
            audioNuevoTicket.volume = 0.8;
            
            audioRecordatorio = new Audio('/sonidos/recordatorio_alerta_nueva_incidencia.mp3');
            audioRecordatorio.preload = 'auto';
            audioRecordatorio.load();
            audioRecordatorio.volume = 0.8;

            audioNoConfirma = new Audio('/sonidos/alerta_no_confirma.wav');
            audioNoConfirma.preload = 'auto';
            audioNoConfirma.load();
            audioNoConfirma.volume = 0.8;

            audioConfirma = new Audio('/sonidos/alerta_confirma.wav');
            audioConfirma.preload = 'auto';
            audioConfirma.load();
            audioConfirma.volume = 0.8;
            
            console.log("🔊 Sonidos precargados automáticamente");
        } catch(e) {
            console.log("Error precargando sonidos:", e);
        }
    }
    
    function reproducirSonidoNuevoTicket() {
        encolarSonido('/sonidos/sonito_alerta_nueva_incidencia.mp3');
    }
    
    function reproducirSonidoRecordatorio() {
        encolarSonido('/sonidos/recordatorio_alerta_nueva_incidencia.mp3');
    }

    function reproducirSonidoNoConfirma() {
        encolarSonido('/sonidos/alerta_no_confirma.wav');
    }

    function reproducirSonidoConfirma() {
        encolarSonido('/sonidos/alerta_confirma.wav');
    }

    // Desbloquear audio al primer clic del usuario (bypass autoplay policy)
    let audioDesbloqueado = false;
    const unlockAudio = new Audio();
    function desbloquearAudio() {
        if (audioDesbloqueado) return;
        audioDesbloqueado = true;
        unlockAudio.src = '/sonidos/sonito_alerta_nueva_incidencia.mp3';
        unlockAudio.load();
        unlockAudio.play().then(() => { unlockAudio.pause(); }).catch(() => {});
        document.removeEventListener('click', desbloquearAudio);
        document.removeEventListener('keydown', desbloquearAudio);
    }
    document.addEventListener('click', desbloquearAudio, { once: true });
    document.addEventListener('keydown', desbloquearAudio, { once: true });

    // ============================================
    // CONFIGURAR SOCKET.IO
    // ============================================
    function conectarSocket() {
        try {
            socket = io();
            
            socket.on('connect', () => {
                console.log("🔌 Socket.IO conectado - alertas en tiempo real");
            });
            
            // ESCUCHAR EVENTO DE NUEVO TICKET
            socket.on('nuevo-ticket', (ticket) => {
                if (!sincronizado) return;
                console.log(`🆕 NUEVO TICKET detectado por Socket.IO: ${ticket.name}`);
                
                // Verificar si ya lo hemos visto
                if (!ticketsVistos.has(ticket.name)) {
                    // Sonido INMEDIATO
                    reproducirSonidoNuevoTicket();
                    // Alerta visual
                    lanzarAlerta(ticket, 'NUEVA INCIDENCIA REGISTRADA', '#4ade80', false, 'nueva');
                    ticketsVistos.add(ticket.name);
                    guardarTicketsVistos();
                    ticketsAbiertosPendientes.add(ticket.name);
                    // Agregar al dashboard en tiempo real
                    if (window.globalTickets) {
                        window.globalTickets.unshift(ticket);
                        if (typeof window.renderData === 'function') window.renderData();
                    }
                }
            });
            
            // ESCUCHAR EVENTO DE TICKET ACTUALIZADO (confirmación, estado)
            socket.on('ticket-actualizado', (ticket) => {
                if (!sincronizado) return;
                console.log(`🔄 TICKET ACTUALIZADO por Socket.IO: ${ticket.name}`);
                if (window.globalTickets) {
                    const idx = window.globalTickets.findIndex(t => t.name === ticket.name);
                    if (idx >= 0) Object.assign(window.globalTickets[idx], ticket);
                    else window.globalTickets.unshift(ticket);
                    if (typeof window.gestionarAlertasGlobales === 'function') {
                        window.gestionarAlertasGlobales(window.globalTickets);
                    }
                    if (typeof window.renderData === 'function') window.renderData();
                }
            });

            socket.on('disconnect', () => {
                console.log("Socket.IO desconectado - reintentando...");
                setTimeout(conectarSocket, 3000);
            });
            
        } catch(e) {
            console.log("Error conectando Socket.IO:", e);
        }
    }

    // ============================================
    // FUNCIÓN PRINCIPAL (polling de respaldo)
    // ============================================
    window.gestionarAlertasGlobales = function(tickets) {
        if (!tickets || !Array.isArray(tickets)) return;

        // NUEVOS TICKETS (polling de respaldo - sin sonido en primera carga)
        const abiertos = tickets.filter(t => t.estado === 'Abierto');
        abiertos.forEach(t => {
            if (!ticketsVistos.has(t.name)) {
                if (!document.querySelector(`.notification-glass[data-ticket="${t.name}"]`)) {
                    if (sincronizado) {
                        reproducirSonidoNuevoTicket();
                        lanzarAlerta(t, 'NUEVA INCIDENCIA REGISTRADA', '#4ade80', false, 'nueva');
                    }
                }
                ticketsVistos.add(t.name);
                guardarTicketsVistos();
                ticketsAbiertosPendientes.add(t.name);
            }
        });

        // DETECCIÓN DE CONFIRMACIÓN (sin cambios)
        tickets.forEach(ticket => {
            const confirmacionActual = getConfirmacionUsuario(ticket);
            if (confirmacionActual === null) return;
            
            const id = ticket.name;
            
            if (!sincronizado) {
                estadoConfirmacionPrevio[id] = confirmacionActual;
                if (confirmacionActual === 'SI' && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    ticketsConfirmadosPendientes.add(id);
                }
                if (confirmacionActual === 'NO' && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    ticketsNoConfirmados.add(id);
                }
                return;
            }

            const confirmacionAnterior = estadoConfirmacionPrevio[id];
            
            // Primera vez que vemos este ticket después del sync inicial → solo guardar estado, no alertar
            if (confirmacionAnterior === undefined) {
                estadoConfirmacionPrevio[id] = confirmacionActual;
                if (confirmacionActual === 'SI' && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    ticketsConfirmadosPendientes.add(id);
                }
                if (confirmacionActual === 'NO' && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    ticketsNoConfirmados.add(id);
                }
                return;
            }
            
            if (confirmacionActual === 'NO' && confirmacionAnterior !== 'NO' && !ticketsNoConfirmados.has(id)) {
                reproducirSonidoNoConfirma();
                lanzarAlerta(ticket, '⚠️ EL USUARIO NO ESTÁ DE ACUERDO CON LA INCIDENCIA', '#ef4444', false, 'no-confirmado');
                ticketsNoConfirmados.add(id);
            }
            
            if (confirmacionActual === 'SI' && confirmacionAnterior !== 'SI') {
                reproducirSonidoConfirma();
                if (ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    if (!ticketsConfirmadosPendientes.has(id)) {
                        ticketsConfirmadosPendientes.add(id);
                        lanzarAlerta(ticket, '✅ USUARIO CONFIRMÓ LA RESOLUCIÓN', '#a855f7', true, 'confirmado-pendiente');
                    }
                } else {
                    lanzarAlerta(ticket, '✅ USUARIO CONFIRMÓ LA RESOLUCIÓN', '#a855f7', false, 'confirmado');
                }
            }
            
            if (confirmacionAnterior === 'SI' && confirmacionActual !== 'SI') {
                ticketsConfirmadosPendientes.delete(id);
            }

            estadoConfirmacionPrevio[id] = confirmacionActual;
        });

        // LIMPIAR TICKETS QUE CAMBIARON DE ESTADO
        tickets.forEach(ticket => {
            const id = ticket.name;
            
            if (ticket.estado !== 'Abierto') {
                if (ticketsAbiertosPendientes.has(id)) {
                    ticketsAbiertosPendientes.delete(id);
                }
            }
            
            const estaResueltoOCerrado = (ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado');
            if (estaResueltoOCerrado) {
                ticketsConfirmadosPendientes.delete(id);
                ticketsNoConfirmados.delete(id);
            }
        });

        if (!sincronizado) {
            sincronizado = true;
            console.log("🔔 SISTEMA DE ALERTAS INICIADO");
        }

        gestionarCicloRecordatorios();
    };

    // ============================================
    // HISTORIAL DE NOTIFICACIONES
    // ============================================
    const STORAGE_KEY = 'notifHistory';
    let notifHistory = [];
    let notifNoLeidas = 0;

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) notifHistory = JSON.parse(stored);
    } catch(e) {}

    function agregarAlHistorial(ticket, titulo, tipo) {
        const entry = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 4),
            timestamp: new Date().toISOString(),
            ticketId: ticket?.name || '',
            asunto: ticket?.asunto || 'Sin asunto',
            estado: ticket?.estado || '',
            titulo: titulo,
            tipo: tipo || 'normal',
            color: titulo.includes('RECORDATORIO') ? '#fbbf24' :
                   titulo.includes('CONFIRMÓ') ? '#a855f7' :
                   titulo.includes('NO ESTÁ') ? '#ef4444' : '#4ade80'
        };
        notifHistory.unshift(entry);
        if (notifHistory.length > 200) notifHistory.length = 200;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notifHistory)); } catch(e) {}
        notifNoLeidas++;
        actualizarBadge();
    }

    function actualizarBadge() {
        const badge = document.getElementById('notif-badge');
        if (!badge) return;
        if (notifNoLeidas > 0) {
            badge.style.display = 'flex';
            badge.textContent = notifNoLeidas > 99 ? '99+' : notifNoLeidas;
        } else {
            badge.style.display = 'none';
        }
    }

    function renderHistorial() {
        const list = document.getElementById('notif-list');
        if (!list) return;
        if (notifHistory.length === 0) {
            list.innerHTML = '<div style="text-align:center; padding:30px; color:#64748b; font-size:0.85rem;">No hay alertas registradas</div>';
            return;
        }
        let html = '';
        notifHistory.slice(0, 100).forEach(e => {
            const fecha = new Date(e.timestamp);
            const hora = fecha.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
            const fechaStr = fecha.toLocaleDateString('es-PE');
            html += `
                <div style="padding:10px 12px; margin-bottom:6px; background:rgba(255,255,255,0.03); border-radius:8px; border-left:3px solid ${e.color}; cursor:pointer;" onclick="window.open('https://recursos-humanos-erp.shalom.com.pe/app/soporte-sistemas/${e.ticketId}','_blank')">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="font-size:0.65rem; color:${e.color}; font-weight:bold;">${e.titulo}</span>
                        <span style="font-size:0.6rem; color:#64748b;">${fechaStr} ${hora}</span>
                    </div>
                    <div style="font-size:0.75rem; color:#e2e8f0; font-weight:500;">${e.asunto}</div>
                    <div style="font-size:0.6rem; color:#64748b; margin-top:2px;">${e.ticketId} ${e.estado ? '| '+e.estado : ''}</div>
                </div>
            `;
        });
        if (notifHistory.length > 100) {
            html += '<div style="text-align:center; padding:10px; color:#64748b; font-size:0.7rem;">Solo se muestran las últimas 100 alertas</div>';
        }
        list.innerHTML = html;
    }

    function initNotifPanel() {
        actualizarBadge();
        const btn = document.getElementById('notif-history-btn');
        const panel = document.getElementById('notif-panel');
        const closeBtn = document.getElementById('notif-close');
        const clearBtn = document.getElementById('notif-clear-all');
        if (!btn || !panel) return;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = panel.style.display !== 'none';
            panel.style.display = isOpen ? 'none' : 'block';
            if (!isOpen) {
                renderHistorial();
                notifNoLeidas = 0;
                actualizarBadge();
            }
        });
        if (closeBtn) closeBtn.addEventListener('click', () => { panel.style.display = 'none'; });
        if (clearBtn) clearBtn.addEventListener('click', () => {
            notifHistory = [];
            notifNoLeidas = 0;
            try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
            actualizarBadge();
            renderHistorial();
        });
        document.addEventListener('click', (e) => {
            if (panel.style.display !== 'none' && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
                panel.style.display = 'none';
            }
        });
    }

    // ============================================
    // RECORDATORIOS CADA 2 MINUTOS CON SONIDO
    // ============================================
    function gestionarCicloRecordatorios() {
        if (recordatorioInterval) return;

        recordatorioInterval = setInterval(() => {
            if (!window.globalTickets) return;

            let recordatoriosMostrados = false;

            ticketsAbiertosPendientes.forEach(ticketId => {
                const ticket = window.globalTickets.find(t => t.name === ticketId);
                if (ticket && ticket.estado === 'Abierto') {
                    reproducirSonidoNuevoTicket();
                    lanzarAlerta(ticket, '🔔 RECORDATORIO: INCIDENCIA PENDIENTE - AÚN EN ABIERTO', '#fbbf24', true, 'recordatorio-abierto');
                    recordatoriosMostrados = true;
                } else if (ticket) {
                    ticketsAbiertosPendientes.delete(ticketId);
                }
            });

            ticketsConfirmadosPendientes.forEach(ticketId => {
                const ticket = window.globalTickets.find(t => t.name === ticketId);
                if (ticket && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    reproducirSonidoConfirma();
                    lanzarAlerta(ticket, '🔔 RECORDATORIO: USUARIO CONFIRMÓ - PENDIENTE DE CIERRE', '#a855f7', true, 'recordatorio-confirma');
                    recordatoriosMostrados = true;
                } else if (ticket) {
                    ticketsConfirmadosPendientes.delete(ticketId);
                }
            });

            ticketsNoConfirmados.forEach(ticketId => {
                const ticket = window.globalTickets.find(t => t.name === ticketId);
                if (ticket && ticket.estado !== 'Resuelto' && ticket.estado !== 'Cerrado') {
                    reproducirSonidoNoConfirma();
                    lanzarAlerta(ticket, '🔔 RECORDATORIO: USUARIO NO CONFIRMÓ - REQUIERE ATENCIÓN', '#ef4444', true, 'recordatorio-noconfirma');
                    recordatoriosMostrados = true;
                } else if (ticket) {
                    ticketsNoConfirmados.delete(ticketId);
                }
            });

            if (recordatoriosMostrados) {
                console.log("🔔 Recordatorios enviados");
            }

        }, 60000); // 1 MINUTO
    }

    // ============================================
    // FUNCIONES AUXILIARES
    // ============================================
    function getConfirmacionUsuario(ticket) {
        let valor = null;
        
        if (ticket.confirmacion_usuario !== undefined && ticket.confirmacion_usuario !== null) {
            valor = ticket.confirmacion_usuario;
        }
        else if (ticket.confirmacion_usuario_seccion && ticket.confirmacion_usuario_seccion.confirmacion_usuario !== undefined) {
            valor = ticket.confirmacion_usuario_seccion.confirmacion_usuario;
        }
        else if (ticket.confirmacion === "Sí" || ticket.confirmacion === "No") {
            valor = ticket.confirmacion;
        }
        
        // Texto explícito "Sí" → usuario está de acuerdo
        if (valor === "Sí" || valor === "SI" || valor === "si" || valor === "Si") {
            return 'SI';
        }
        // Texto explícito "No" → usuario NO está de acuerdo
        if (valor === "No" || valor === "NO" || valor === "no") {
            return 'NO';
        }
        // Checkbox marcado (true/1) → usuario marcó "Sí" (confirmó)
        if (valor === true || valor === 1 || valor === "1") {
            return 'SI';
        }
        // false, 0, null, undefined, "" → sin respuesta, se omite
        return null;
    }
    //
    function lanzarAlerta(ticket, titulo, color, esPersistente = false, tipo = 'normal') {
    const container = document.getElementById('notification-container');
    if (!container) return;

    // Evitar duplicados para recordatorios
    if (tipo === 'recordatorio-abierto' || tipo === 'recordatorio' || tipo === 'recordatorio-confirma' || tipo === 'recordatorio-noconfirma') {
        const alertaExistente = document.querySelector(`.notification-glass[data-ticket="${ticket.name}"][data-tipo="recordatorio"]`);
        if (alertaExistente) return;
    }

    const div = document.createElement('div');
    div.className = 'notification-glass';
    div.setAttribute('data-ticket', ticket.name);
    div.setAttribute('data-tipo', tipo === 'recordatorio-abierto' || tipo === 'recordatorio-confirma' || tipo === 'recordatorio-noconfirma' ? 'recordatorio' : tipo);
    div.style.borderLeft = `5px solid ${color}`;
    div.style.backgroundColor = 'rgba(10, 10, 10, 0.98)';
    div.style.cursor = 'pointer';
    
    let icono = titulo.includes('RECORDATORIO') ? 'fa-solid fa-clock' : 
                titulo.includes('CONFIRMÓ') ? 'fa-solid fa-circle-check' :
                titulo.includes('NO ESTÁ') ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-envelope';
    
    let mensajeAdicional = '';
    if (titulo.includes('CONFIRMÓ')) {
        mensajeAdicional = '<div style="font-size: 0.7rem; color: #a855f7; margin-top: 5px;">✅ Proceda a cerrar la incidencia</div>';
    } else if (titulo.includes('RECORDATORIO') && titulo.includes('ABIERTO')) {
        mensajeAdicional = '<div style="font-size: 0.65rem; color: #fbbf24; margin-top: 5px;">⏰ El ticket sigue en estado Abierto - Requiere atención</div>';
    }
    
    // URL del ERP para abrir el ticket
    const erpUrl = `https://recursos-humanos-erp.shalom.com.pe/app/soporte-sistemas/${ticket.name}`;
    
    div.innerHTML = `
        <div class="titulo-alerta" style="font-size: 0.8rem; color: ${color}; font-weight: bold;">
            <i class="${icono}"></i> ${titulo}
        </div>
        <div style="font-size: 0.9rem; margin: 5px 0; color: #fff; font-weight: 600;">
            ${ticket.asunto || 'Sin asunto'}
        </div>
        <div style="font-size: 0.7rem; opacity: 0.7; color: #ccc;">
            Ticket: ${ticket.name} | Estado: ${ticket.estado || 'Desconocido'}
        </div>
        ${mensajeAdicional}
        <div style="font-size: 0.65rem; color: ${color}; margin-top: 8px;">
            <i class="fa-solid fa-external-link-alt"></i> Haz clic para abrir en ERP
        </div>
    `;

    // 🔥 ACCIÓN AL HACER CLIC: Abrir el ticket en el ERP
    div.addEventListener('click', () => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0";
        div.style.transform = "translateX(40px)";
        setTimeout(() => div.remove(), 300);
        
        // Abrir el ticket en el ERP en una nueva pestaña
        window.open(erpUrl, '_blank');
    });

    container.prepend(div);

    // Guardar en historial
    agregarAlHistorial(ticket, titulo, tipo);

    // 🔥 AUTO-CERRAR después de 15 segundos (para que no se quede fija)
    if (!esPersistente || tipo === 'recordatorio-abierto' || tipo === 'recordatorio-confirma' || tipo === 'recordatorio-noconfirma') {
        setTimeout(() => {
            if (div && div.parentNode) {
                div.style.transition = "all 0.8s ease";
                div.style.opacity = "0";
                div.style.transform = "translateX(40px)";
                setTimeout(() => div.remove(), 800);
            }
        }, 15000); // 15 segundos
    } else {
        // Para alertas persistentes, 30 segundos
        setTimeout(() => {
            if (div && div.parentNode) {
                div.style.transition = "all 0.8s ease";
                div.style.opacity = "0";
                div.style.transform = "translateX(40px)";
                setTimeout(() => div.remove(), 800);
            }
        }, 30000);
    }
}

    // ============================================
    // INICIALIZACIÓN AUTOMÁTICA
    // ============================================
    precargarSonidos();
    conectarSocket();
    initNotifPanel();
    
    // Funciones de debug
    window.probarSonidoNuevo = reproducirSonidoNuevoTicket;
    window.probarSonidoRecordatorio = reproducirSonidoRecordatorio;
    window.obtenerTicketsAbiertosPendientes = () => Array.from(ticketsAbiertosPendientes);
    
})();
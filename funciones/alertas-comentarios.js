// ============================================
// SISTEMA DE ALERTAS PARA COMENTARIOS NUEVOS
// SOLO DETECTA COMENTARIOS POSTERIORES A LA CARGA INICIAL
// ============================================

(function() {
    // ============================================
    // SONIDO PARA COMENTARIOS NUEVOS
    // ============================================
    let audioComentario = null;
    function precargarSonidoComentario() {
        try {
            audioComentario = new Audio('/sonidos/alerta_comentario.wav');
            audioComentario.preload = 'auto';
            audioComentario.load();
            audioComentario.volume = 0.8;
        } catch(e) {}
    }
    function reproducirSonidoComentario() {
        if (typeof window.__encolarSonido === 'function') {
            window.__encolarSonido('/sonidos/alerta_comentario.wav');
        } else {
            try {
                if (audioComentario) {
                    audioComentario.currentTime = 0;
                    audioComentario.play().catch(() => {});
                }
            } catch(e) {}
        }
    }
    // Desbloquear en primer clic
    document.addEventListener('click', () => {
        if (audioComentario) {
            audioComentario.play().then(() => { audioComentario.pause(); audioComentario.currentTime = 0; }).catch(() => {});
        }
    }, { once: true });

    // ============================================
    // VARIABLES PRIVADAS
    // ============================================
    let historialComentarios = new Map();     // Guarda TODOS los comentarios vistos
    let alertasMostradas = new Set();         // Evita duplicados
    let intervalVerificacion = null;
    let sincronizacionInicial = false;
    let tiempoInicioSistema = Date.now();
    
    const CONFIG = {
        INTERVALO_VERIFICACION: 15000,  // 15 segundos
        DURACION_ALERTA: 10000          // 10 segundos
    };
    
    // ============================================
    // FUNCIÓN PARA LIMPIAR HTML DE COMENTARIOS
    // ============================================
    function limpiarHTML(contenido) {
        if (!contenido) return '';
        // Eliminar etiquetas HTML pero mantener el texto
        let limpio = contenido
            .replace(/<div[^>]*>/g, ' ')
            .replace(/<\/div>/g, ' ')
            .replace(/<p[^>]*>/g, ' ')
            .replace(/<\/p>/g, ' ')
            .replace(/<br[^>]*>/g, ' ')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return limpio;
    }
    
    // ============================================
    // FUNCIÓN PARA EXTRAER COMENTARIOS CON FECHA
    // ============================================
    function extraerComentariosConFecha(ticket) {
        const comentarios = [];
        
        // Función para procesar un comentario individual
        function procesarComentario(comentario, fuente) {
            if (!comentario) return null;
            
            // Extraer contenido
            let contenido = comentario.content || comentario.comment || comentario.mensaje || comentario.texto || '';
            if (typeof contenido !== 'string') return null;
            if (!contenido.trim()) return null;
            
            // Limpiar HTML para comparación
            const contenidoLimpio = limpiarHTML(contenido);
            if (!contenidoLimpio) return null;
            
            // Extraer autor
            let autor = comentario.owner || comentario.author || comentario.by || comentario.added_by || comentario.user || '';
            if (autor && typeof autor === 'string') {
                autor = autor.trim();
            } else {
                autor = '';
            }
            
            // Extraer fecha CRÍTICO - usamos la fecha del comentario
            let fecha = null;
            let timestamp = 0;
            
            if (comentario.creation) {
                fecha = new Date(comentario.creation.replace(' ', 'T'));
                if (!isNaN(fecha.getTime())) timestamp = fecha.getTime();
            }
            if ((!timestamp || timestamp === 0) && comentario.created_at) {
                fecha = new Date(comentario.created_at.replace(' ', 'T'));
                if (!isNaN(fecha.getTime())) timestamp = fecha.getTime();
            }
            if ((!timestamp || timestamp === 0) && comentario.timestamp) {
                timestamp = comentario.timestamp;
                fecha = new Date(timestamp);
            }
            if ((!timestamp || timestamp === 0) && comentario.date) {
                fecha = new Date(comentario.date);
                if (!isNaN(fecha.getTime())) timestamp = fecha.getTime();
            }
            
            // Si no hay fecha, usar la fecha de modificación del ticket
            if ((!timestamp || timestamp === 0) && ticket.modified) {
                fecha = new Date(ticket.modified.replace(' ', 'T'));
                if (!isNaN(fecha.getTime())) timestamp = fecha.getTime();
            }
            
            // Último recurso: usar timestamp actual (pero esto es malo)
            if (!timestamp || timestamp === 0) {
                timestamp = Date.now();
                fecha = new Date(timestamp);
            }
            
            // Crear un ID único para este comentario basado en contenido y autor
            // Esto es más confiable que los IDs del ERP
            const hashId = btoa(encodeURIComponent(`${contenidoLimpio}-${autor}-${timestamp}`)).substring(0, 50);
            
            return {
                id: comentario.name || hashId,
                hashId: hashId,
                contenido: contenidoLimpio,
                contenidoOriginal: contenido,
                autor: autor,
                fecha: fecha,
                timestamp: timestamp,
                fuente: fuente
            };
        }
        
        // Buscar en 'comments' (array)
        if (ticket.comments && Array.isArray(ticket.comments)) {
            for (const c of ticket.comments) {
                const comentario = procesarComentario(c, 'comments');
                if (comentario) comentarios.push(comentario);
            }
        }
        
        // Buscar en '_comments' (JSON string o array)
        if (ticket._comments) {
            try {
                let parsed = ticket._comments;
                if (typeof parsed === 'string') {
                    parsed = JSON.parse(parsed);
                }
                if (Array.isArray(parsed)) {
                    for (const c of parsed) {
                        const comentario = procesarComentario(c, '_comments');
                        if (comentario) comentarios.push(comentario);
                    }
                }
            } catch(e) {}
        }
        
        // Buscar en 'comentarios'
        if (ticket.comentarios && Array.isArray(ticket.comentarios)) {
            for (const c of ticket.comentarios) {
                const comentario = procesarComentario(c, 'comentarios');
                if (comentario) comentarios.push(comentario);
            }
        }
        
        // Ordenar por timestamp (más reciente primero)
        comentarios.sort((a, b) => b.timestamp - a.timestamp);
        
        return comentarios;
    }
    
    // ============================================
    // FUNCIÓN PARA DETECTAR COMENTARIOS NUEVOS
    // ============================================
    function detectarComentariosNuevos(ticketsActuales) {
        const comentariosNuevos = [];
        
        for (const ticket of ticketsActuales) {
            const ticketId = ticket.name;
            if (!ticketId) continue;
            
            // Obtener todos los comentarios actuales del ticket
            const comentariosActuales = extraerComentariosConFecha(ticket);
            if (comentariosActuales.length === 0) continue;
            
            // Obtener historial previo de este ticket
            const historialPrev = historialComentarios.get(ticketId) || new Set();
            
            // Verificar cada comentario actual
            for (const comentario of comentariosActuales) {
                // Si este comentario NO está en el historial previo, es NUEVO
                if (!historialPrev.has(comentario.hashId)) {
                    comentariosNuevos.push({
                        ticketId: ticketId,
                        ticketAsunto: ticket.asunto || ticket.subject || 'Sin asunto',
                        ticketEstado: ticket.estado || 'Desconocido',
                        ticketGestor: ticket.gestor || 'No asignado',
                        ticketUrl: ticket.name ? `https://recursos-humanos-erp.shalom.com.pe/app/soporte-sistemas/${ticket.name}` : null,
                        comentario: comentario
                    });
                }
            }
            
            // Actualizar historial con TODOS los comentarios actuales
            const nuevoHistorial = new Set();
            for (const c of comentariosActuales) {
                nuevoHistorial.add(c.hashId);
            }
            historialComentarios.set(ticketId, nuevoHistorial);
        }
        
        return comentariosNuevos;
    }
    
    // ============================================
    // FUNCIÓN PARA DETERMINAR ROL DEL AUTOR
    // ============================================
    function determinarRolAutor(autor, ticket) {
        const autorLower = (autor || '').toLowerCase();
        
        // Lista de emails de soporte
        const emailsSoporte = [
            'diegof', 'leonardo', 'joaquinoc', 'jhoseph', 'angel', 'cristhianj', 'andrefh',
            '@overskull.pe', 'soporte', 'support'
        ];
        
        for (const email of emailsSoporte) {
            if (autorLower.includes(email)) {
                return { rol: 'soporte', icono: 'fa-headset', color: '#8b5cf6', nombre: 'Soporte' };
            }
        }
        
        // Verificar si es gestor asignado
        const gestor = (ticket.ticketGestor || ticket.gestor || '').toLowerCase();
        if (gestor && autorLower.includes(gestor)) {
            return { rol: 'gestor', icono: 'fa-user-tie', color: '#f59e0b', nombre: 'Gestor' };
        }
        
        // Usuario normal
        let nombreMostrar = autor;
        if (nombreMostrar && nombreMostrar.includes('@')) {
            nombreMostrar = nombreMostrar.split('@')[0];
        }
        
        return { rol: 'usuario', icono: 'fa-user', color: '#3b82f6', nombre: 'Usuario', nombreMostrar: nombreMostrar };
    }
    
    // ============================================
    // FUNCIÓN PARA MOSTRAR ALERTA
    // ============================================
    function mostrarAlertaComentario(data) {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        const { ticketId, ticketAsunto, ticketEstado, comentario } = data;
        const rolInfo = determinarRolAutor(comentario.autor, data);
        
        // Evitar mostrar la misma alerta dos veces
        const alertaId = `${ticketId}-${comentario.hashId}`;
        if (alertasMostradas.has(alertaId)) return;
        
        // Limitar alertas visibles
        if (alertasMostradas.size >= 3) {
            // Eliminar la más antigua (solo visual, no la marcamos como no mostrada)
            // Las alertas se limpian solas al cerrarse
        }
        
        // Truncar comentario para preview
        let preview = comentario.contenido;
        if (preview.length > 80) {
            preview = preview.substring(0, 77) + '...';
        }
        
        // Nombre a mostrar
        let nombreAutor = comentario.autor;
        if (nombreAutor && nombreAutor.includes('@')) {
            nombreAutor = nombreAutor.split('@')[0];
        }
        if (rolInfo.rol === 'usuario' && rolInfo.nombreMostrar) {
            nombreAutor = rolInfo.nombreMostrar;
        }
        
        const div = document.createElement('div');
        div.className = 'notification-glass comment-alert';
        div.setAttribute('data-ticket', ticketId);
        div.setAttribute('data-comment-id', alertaId);
        div.style.borderLeft = `4px solid ${rolInfo.color}`;
        div.style.cursor = 'pointer';
        
        // Formatear tiempo
        const fechaRelativa = formatTiempoRelativo(comentario.fecha);
        
        div.innerHTML = `
            <div style="display: flex; gap: 10px;">
                <div style="
                    width: 34px; 
                    height: 34px; 
                    border-radius: 50%; 
                    background: ${rolInfo.color}20; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center;
                    flex-shrink: 0;
                ">
                    <i class="fa-solid ${rolInfo.icono}" style="color: ${rolInfo.color}; font-size: 0.9rem;"></i>
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                        <span style="font-weight: bold; color: ${rolInfo.color}; font-size: 0.65rem;">
                            <i class="fa-solid fa-comment"></i> NUEVO COMENTARIO
                        </span>
                        <span style="font-size: 0.55rem; color: #64748b;">${fechaRelativa}</span>
                    </div>
                    <div style="font-weight: 600; font-size: 0.7rem; margin-bottom: 2px;">
                        ${escapeHtml(nombreAutor)}
                        <span style="background: ${rolInfo.color}20; color: ${rolInfo.color}; padding: 1px 5px; border-radius: 10px; font-size: 0.55rem; margin-left: 5px;">
                            ${rolInfo.nombre}
                        </span>
                    </div>
                    <div style="font-size: 0.65rem; color: #cbd5e1; margin: 3px 0; line-height: 1.3;">
                        "${escapeHtml(preview)}"
                    </div>
                    <div style="display: flex; gap: 6px; margin-top: 4px;">
                        <code style="background: rgba(255,255,255,0.05); padding: 1px 4px; border-radius: 3px; font-size: 0.55rem;">${escapeHtml(ticketId)}</code>
                        <span style="font-size: 0.55rem; color: #64748b;">● ${escapeHtml(ticketEstado)}</span>
                    </div>
                </div>
            </div>
        `;
        
        // Click abre el ticket
        div.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof window.verDetalle === 'function') {
                window.verDetalle(ticketId);
            }
            cerrarAlerta(div, alertaId);
        });
        
        container.prepend(div);
        alertasMostradas.add(alertaId);
        
        // Auto-cerrar después de DURACION_ALERTA
        setTimeout(() => {
            cerrarAlerta(div, alertaId);
        }, CONFIG.DURACION_ALERTA);
        
        console.log(`📢 Alerta comentario: ${ticketId} | ${nombreAutor} | "${preview.substring(0, 30)}..."`);
    }
    
    function cerrarAlerta(div, alertaId) {
        if (div && div.parentNode) {
            div.style.opacity = '0';
            div.style.transform = 'translateX(40px)';
            setTimeout(() => {
                if (div.parentNode) div.remove();
                alertasMostradas.delete(alertaId);
            }, 300);
        } else {
            alertasMostradas.delete(alertaId);
        }
    }
    
    // ============================================
    // FUNCIÓN PARA FORMATEAR TIEMPO RELATIVO
    // ============================================
    function formatTiempoRelativo(fecha) {
        if (!fecha) return 'recientemente';
        const ahora = new Date();
        const diffMs = ahora - fecha;
        const diffMin = Math.floor(diffMs / 60000);
        const diffHoras = Math.floor(diffMin / 60);
        const diffDias = Math.floor(diffHoras / 24);
        
        if (diffMin < 1) return 'hace segundos';
        if (diffMin < 60) return `hace ${diffMin} min`;
        if (diffHoras < 24) return `hace ${diffHoras} h`;
        return `hace ${diffDias} d`;
    }
    
    // ============================================
    // FUNCIÓN PARA ESCAPAR HTML
    // ============================================
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/\n/g, ' ');
    }
    
    // ============================================
    // FUNCIÓN PRINCIPAL
    // ============================================
    window.gestionarAlertasComentarios = function(tickets) {
        if (!tickets || !Array.isArray(tickets) || tickets.length === 0) return;
        
        // Primera sincronización - guardar estado inicial de TODOS los comentarios
        if (!sincronizacionInicial) {
            console.log(`🔍 [Comentarios] Escaneando ${tickets.length} tickets por primera vez...`);
            
            for (const ticket of tickets) {
                const ticketId = ticket.name;
                if (!ticketId) continue;
                
                const comentarios = extraerComentariosConFecha(ticket);
                if (comentarios.length > 0) {
                    const historial = new Set();
                    for (const c of comentarios) {
                        historial.add(c.hashId);
                    }
                    historialComentarios.set(ticketId, historial);
                }
            }
            
            sincronizacionInicial = true;
            console.log(`✅ [Comentarios] Inicialización completa - monitoreando ${historialComentarios.size} tickets con comentarios`);
            return;
        }
        
        // Detectar comentarios nuevos
        const comentariosNuevos = detectarComentariosNuevos(tickets);
        
        if (comentariosNuevos.length > 0) {
            console.log(`💬 [Comentarios] ¡${comentariosNuevos.length} comentario(s) NUEVO(S) detectado(s)!`);
            
            // Ordenar por fecha (MÁS ANTIGUOS PRIMERO)
            comentariosNuevos.sort((a, b) => a.comentario.timestamp - b.comentario.timestamp);
            
            // Mostrar alertas con delay
            comentariosNuevos.forEach((comentario, idx) => {
                setTimeout(() => {
                    reproducirSonidoComentario();
                    mostrarAlertaComentario(comentario);
                }, idx * 500);
            });
        }
    };
    
    // ============================================
    // INICIAR VERIFICACIÓN PERIÓDICA
    // ============================================
    function iniciarVerificacion() {
        if (intervalVerificacion) return;
        
        intervalVerificacion = setInterval(() => {
            if (window.globalTickets && Array.isArray(window.globalTickets)) {
                window.gestionarAlertasComentarios(window.globalTickets);
            }
        }, CONFIG.INTERVALO_VERIFICACION);
        
        console.log(`🔄 [Comentarios] Verificando cada ${CONFIG.INTERVALO_VERIFICACION/1000} segundos`);
    }
    
    // ============================================
    // FUNCIONES DE DEBUG
    // ============================================
    window.debugComentarios = {
        historial: () => {
            const resultado = [];
            for (const [id, historial] of historialComentarios.entries()) {
                resultado.push({ ticketId: id, cantidadComentarios: historial.size });
            }
            console.table(resultado);
        },
        reset: () => {
            historialComentarios.clear();
            alertasMostradas.clear();
            sincronizacionInicial = false;
            console.log("🔄 [Comentarios] Historial reiniciado");
        },
        verTicket: (ticketId) => {
            const historial = historialComentarios.get(ticketId);
            if (historial) {
                console.log(`Ticket ${ticketId}: ${historial.size} comentarios en historial`);
            } else {
                console.log(`Ticket ${ticketId}: no está en el historial`);
            }
        }
    };
    
    // Iniciar
    precargarSonidoComentario();
    iniciarVerificacion();
    
})();
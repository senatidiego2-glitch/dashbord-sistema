// ============================================
// ALERTAS ESPECIALES: CUANDO EL CREADOR COMENTA
// ============================================

let comentariosCreadorVistos = new Set();
let intervaloCreador = null;
let audioAlertaCreador = null;

// Precargar sonido
function precargarSonidoCreador() {
    try {
        // Usar el mismo sonido de recordatorio por ahora
        audioAlertaCreador = new Audio('/sonidos/recordatorio_alerta_nueva_incidencia.mp3');
        audioAlertaCreador.preload = 'auto';
        audioAlertaCreador.load();
        audioAlertaCreador.volume = 0.9;
    } catch(e) {
        console.log("No se pudo precargar sonido");
    }
}

function reproducirSonidoCreador() {
    if (typeof window.__encolarSonido === 'function') {
        window.__encolarSonido('/sonidos/recordatorio_alerta_nueva_incidencia.mp3');
        setTimeout(() => window.__encolarSonido('/sonidos/recordatorio_alerta_nueva_incidencia.mp3'), 500);
    } else if (audioAlertaCreador) {
        try {
            audioAlertaCreador.currentTime = 0;
            audioAlertaCreador.play().catch(() => {});
            setTimeout(() => {
                if (audioAlertaCreador) {
                    audioAlertaCreador.currentTime = 0;
                    audioAlertaCreador.play().catch(() => {});
                }
            }, 400);
        } catch(e) {}
    }
}

function mostrarAlertaCreador(comentario) {
    const container = document.getElementById('notification-container');
    if (!container) return;
    
    // Evitar duplicados
    const alertaExistente = document.querySelector(`.notification-glass[data-ticket-creador="${comentario.ticketId}"]`);
    if (alertaExistente) return;
    
    const div = document.createElement('div');
    div.className = 'notification-glass';
    div.setAttribute('data-ticket-creador', comentario.ticketId);
    
    // Estilo ESPECIAL rojo
    div.style.borderLeft = '5px solid #ef4444';
    div.style.borderTop = '1px solid #ef4444';
    div.style.borderRight = '1px solid #ef4444';
    div.style.borderBottom = '1px solid #ef4444';
    div.style.backgroundColor = 'rgba(20, 10, 10, 0.98)';
    div.style.cursor = 'pointer';
    div.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.5)';
    
    // Limpiar HTML del comentario
    let textoComentario = comentario.comentario || '';
    textoComentario = textoComentario.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (textoComentario.length > 150) textoComentario = textoComentario.substring(0, 150) + '...';
    
    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    
    div.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
            <div style="background: #ef4444; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
                <i class="fa-solid fa-user-check" style="color: white; font-size: 1rem;"></i>
            </div>
            <div style="flex: 1;">
                <div style="font-size: 0.7rem; color: #f87171; text-transform: uppercase; letter-spacing: 1px;">
                    <i class="fa-solid fa-circle-exclamation"></i> RESPUESTA DEL CLIENTE
                </div>
                <div style="font-size: 0.85rem; font-weight: bold; color: #fff;">
                    ${escapeHtml(comentario.ticketId)} - ${escapeHtml(comentario.asunto?.substring(0, 35) || 'Sin asunto')}
                </div>
            </div>
        </div>
        
        <div style="background: rgba(239, 68, 68, 0.1); padding: 10px; border-radius: 8px; margin: 8px 0; border-left: 3px solid #ef4444;">
            <div style="font-size: 0.7rem; color: #fca5a5; margin-bottom: 5px;">
                <i class="fa-solid fa-user"></i> <strong>${escapeHtml(comentario.comentadoPor)}</strong> (creador del ticket)
            </div>
            <div style="font-size: 0.75rem; color: #fed7d7; line-height: 1.4;">
                <i class="fa-solid fa-quote-left" style="font-size: 0.6rem; margin-right: 4px;"></i>
                ${escapeHtml(textoComentario)}
            </div>
        </div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
            <div style="font-size: 0.6rem; color: #f87171;">
                <i class="fa-regular fa-clock"></i> ${new Date(comentario.fecha).toLocaleTimeString()}
            </div>
            <div style="font-size: 0.65rem; color: #ef4444;">
                <i class="fa-solid fa-mouse-pointer"></i> HAZ CLIC PARA RESPONDER
            </div>
        </div>
    `;
    
    div.addEventListener('click', () => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0";
        div.style.transform = "translateX(40px)";
        setTimeout(() => div.remove(), 300);
        if (typeof window.verDetalle === 'function') {
            window.verDetalle(comentario.ticketId);
        }
    });
    
    container.prepend(div);
    
    // AGREGAR TAMBIÉN A LA VISTA DE MÓDULO (SI EXISTE)
    agregarARespuestasVista(comentario);
    
    // Auto-cerrar después de 25 segundos
    setTimeout(() => {
        if (div && div.parentNode) {
            div.style.transition = "all 0.8s ease";
            div.style.opacity = "0";
            div.style.transform = "translateX(40px)";
            setTimeout(() => div.remove(), 800);
        }
    }, 25000);
}

function agregarARespuestasVista(comentario) {
    const lista = document.getElementById('respuestas-creador-lista');
    if (!lista) return;

    // Quitar mensaje de "No hay respuestas" si existe
    if (lista.querySelector('p')?.innerText.includes('No se han detectado')) {
        lista.innerHTML = '';
    }

    const item = document.createElement('div');
    item.className = 'glass';
    item.style.padding = '15px';
    item.style.borderLeft = '4px solid #ef4444';
    item.style.animation = 'fadeInUp 0.5s ease forwards';
    item.style.cursor = 'pointer';

    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    let textoComentario = comentario.comentario || '';
    textoComentario = textoComentario.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    item.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
            <div style="font-weight: bold; color: #fff; font-size: 0.9rem;">
                <i class="fa-solid fa-ticket"></i> ${escapeHtml(comentario.ticketId)}
            </div>
            <div style="font-size: 0.7rem; color: #f87171;">
                <i class="fa-regular fa-clock"></i> ${new Date(comentario.fecha).toLocaleString()}
            </div>
        </div>
        <div style="font-size: 0.8rem; color: #cbd5e1; font-weight: 500; margin-bottom: 10px;">
            ${escapeHtml(comentario.asunto)}
        </div>
        <div style="background: rgba(239, 68, 68, 0.05); padding: 10px; border-radius: 6px; border-left: 2px solid #ef4444;">
            <div style="font-size: 0.7rem; color: #f87171; margin-bottom: 4px;">
                <strong>${escapeHtml(comentario.comentadoPor)}</strong> (Creador)
            </div>
            <div style="font-size: 0.75rem; color: #fff; line-height: 1.4; font-style: italic;">
                "${escapeHtml(textoComentario)}"
            </div>
        </div>
        <div style="margin-top: 10px; display: flex; justify-content: flex-end;">
            <button class="btn-text" style="font-size: 0.7rem; color: #3b82f6;">
                <i class="fa-solid fa-external-link"></i> Ir al ticket
            </button>
        </div>
    `;

    item.addEventListener('click', () => {
        if (typeof window.verDetalle === 'function') {
            window.verDetalle(comentario.ticketId);
        }
    });

    lista.prepend(item);
}

function iniciarVerificacionComentariosCreador() {
    if (intervaloCreador) {
        clearInterval(intervaloCreador);
    }
    
    // Configurar botón de limpiar si existe
    const btnClear = document.getElementById('btnClearRespuestas');
    if (btnClear) {
        btnClear.onclick = () => {
            const lista = document.getElementById('respuestas-creador-lista');
            if (lista) {
                lista.innerHTML = `
                    <div class="glass" style="padding: 40px; text-align: center; grid-column: 1 / -1; color: var(--text-muted);">
                        <i class="fa-solid fa-comments" style="font-size: 3rem; margin-bottom: 15px; opacity: 0.3;"></i>
                        <p>No se han detectado respuestas de creadores recientemente.</p>
                    </div>
                `;
            }
        };
    }
    
    console.log("🔔 Iniciando verificación de comentarios del CREADOR (cada 20 segundos)");
    
    intervaloCreador = setInterval(async () => {
        try {
            const response = await fetch('/api/comentarios-creador');
            const data = await response.json();
            
            if (!data.success) {
                return;
            }
            
            const comentarios = data.comentarios || [];
            
            if (comentarios.length > 0) {
                console.log(`🔔 ${comentarios.length} comentario(s) de CREADOR detectado(s)`);
                
                for (const coment of comentarios) {
                    const idComentario = `${coment.ticketId}-${coment.fecha}`;
                    
                    if (!comentariosCreadorVistos.has(idComentario)) {
                        comentariosCreadorVistos.add(idComentario);
                        mostrarAlertaCreador(coment);
                        reproducirSonidoCreador();
                    }
                }
            }
            
        } catch (e) {
            console.error("Error:", e);
        }
    }, 20000);
}

function detenerVerificacionComentariosCreador() {
    if (intervaloCreador) {
        clearInterval(intervaloCreador);
        intervaloCreador = null;
        console.log("🔕 Verificación detenida");
    }
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    precargarSonidoCreador();
});

window.iniciarVerificacionComentariosCreador = iniciarVerificacionComentariosCreador;
window.detenerVerificacionComentariosCreador = detenerVerificacionComentariosCreador;
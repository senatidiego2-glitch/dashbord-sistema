// ============================================
// ALERTA DE CORTE DE COMENTARIOS
// Horarios: 12:40 PM y 4:40 PM (hora Perú)
// Sonido: sonido_corte_comentario
// ============================================

(function() {
    // ============================================
    // CONFIGURACIÓN
    // ============================================
    const HORARIOS = [
        { hora: 12, minuto: 40, periodo: "PM", nombre: "12:40 PM - Corte de Comentarios (Almuerzo)" },
        { hora: 16, minuto: 40, periodo: "PM", nombre: "4:40 PM - Corte de Comentarios (Fin de Jornada)" }
    ];
    
    // Título de la alerta
    const TITULO_ALERTA = "✂️ CORTE DE COMENTARIOS";
    const COLOR_ALERTA = "#f59e0b"; // Naranja
    
    // Variables
    let audioCorte = null;
    let alertaMostradaHoy = new Set(); // Para no repetir la misma alerta varias veces
    let intervaloVerificacion = null;
    let ultimaFechaVerificada = null;
    
    // ============================================
    // PRECARGAR SONIDO
    // ============================================
    function precargarSonido() {
        try {
            audioCorte = new Audio('/sonidos/sonido_corte_comentario.mp3');
            audioCorte.preload = 'auto';
            audioCorte.load();
            audioCorte.volume = 0.8;
            console.log("🔊 Sonido de corte de comentarios precargado");
        } catch(e) {
            console.log("Error precargando sonido:", e);
        }
    }
    
    // ============================================
    // REPRODUCIR SONIDO (usa la cola global)
    // ============================================
    function reproducirSonidoCorte() {
        if (typeof window.__encolarSonido === 'function') {
            window.__encolarSonido('/sonidos/sonido_corte_comentario.mp3');
        } else if (audioCorte) {
            try {
                audioCorte.currentTime = 0;
                audioCorte.play().catch(() => {});
            } catch(e) {}
        }
    }
    
    // ============================================
    // OBTENER HORA ACTUAL (PERÚ - UTC-5)
    // ============================================
    function getHoraPeru() {
        // Perú está en UTC-5 sin horario de verano
        const ahora = new Date();
        // Convertir a UTC-5
        const horaPeru = new Date(ahora.getTime() - (5 * 60 * 60 * 1000));
        return {
            hora: horaPeru.getUTCHours(),
            minuto: horaPeru.getUTCMinutes(),
            segundo: horaPeru.getUTCSeconds(),
            fecha: horaPeru.toISOString().split('T')[0],
            timestamp: horaPeru.getTime()
        };
    }
    
    // ============================================
    // VERIFICAR SI ES HORA DE ALERTA
    // ============================================
    function esHoraDeAlerta(horaPeru) {
        const { hora, minuto, fecha } = horaPeru;
        
        for (const horario of HORARIOS) {
            // Verificar si la hora y minuto coinciden exactamente
            // Permitir un margen de 30 segundos para evitar perder la alerta
            const horaExacta = hora === horario.hora;
            const minutoExacto = minuto === horario.minuto;
            
            if (horaExacta && minutoExacto) {
                return { esHora: true, horario: horario, fecha: fecha };
            }
        }
        return { esHora: false, horario: null, fecha: fecha };
    }
    
    // ============================================
    // VERIFICAR SI LA ALERTA YA SE MOSTRÓ HOY
    // ============================================
    function yaSeMostroAlerta(fecha, horarioId) {
        const clave = `${fecha}-${horarioId}`;
        return alertaMostradaHoy.has(clave);
    }
    
    function marcarAlertaMostrada(fecha, horarioId) {
        const clave = `${fecha}-${horarioId}`;
        alertaMostradaHoy.add(clave);
        
        // Limpiar alertas de días anteriores (opcional, para no acumular muchas)
        setTimeout(() => {
            alertaMostradaHoy.delete(clave);
        }, 24 * 60 * 60 * 1000); // Limpiar después de 24 horas
    }
    
    // ============================================
    // MOSTRAR ALERTA VISUAL
    // ============================================
    function mostrarAlertaCorte(horario) {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        // Evitar duplicados de la misma alerta en poco tiempo
        const alertaId = `corte-${Date.now()}`;
        
        const div = document.createElement('div');
        div.className = 'notification-glass corte-alert';
        div.setAttribute('data-alerta-id', alertaId);
        div.style.borderLeft = `5px solid ${COLOR_ALERTA}`;
        div.style.backgroundColor = 'rgba(10, 10, 10, 0.98)';
        div.style.cursor = 'pointer';
        
        const ahora = new Date();
        const horaStr = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        
        div.innerHTML = `
            <div style="display: flex; align-items: flex-start; gap: 12px;">
                <div style="
                    width: 40px; 
                    height: 40px; 
                    border-radius: 50%; 
                    background: ${COLOR_ALERTA}20; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center;
                    flex-shrink: 0;
                ">
                    <i class="fa-solid fa-scissors" style="color: ${COLOR_ALERTA}; font-size: 1.2rem;"></i>
                </div>
                <div style="flex: 1;">
                    <div style="font-weight: bold; color: ${COLOR_ALERTA}; margin-bottom: 4px;">
                        <i class="fa-regular fa-clock"></i> ${TITULO_ALERTA}
                    </div>
                    <div style="font-size: 0.85rem; color: #f1f5f9; margin-bottom: 4px;">
                        ${horario.nombre}
                    </div>
                    <div style="font-size: 0.7rem; color: #94a3b8;">
                        <i class="fa-regular fa-calendar"></i> ${new Date().toLocaleDateString('es-PE')} - ${horaStr}
                    </div>
                    <div style="font-size: 0.65rem; color: ${COLOR_ALERTA}; margin-top: 6px;">
                        <i class="fa-solid fa-info-circle"></i> Se recuerda que después de este horario no se procesarán más comentarios hasta el siguiente corte.
                    </div>
                </div>
            </div>
            <div style="margin-top: 10px; text-align: right; font-size: 0.65rem; color: ${COLOR_ALERTA};">
                <i class="fa-solid fa-mouse-pointer"></i> Haz clic para cerrar
            </div>
        `;
        
        // Cerrar al hacer clic
        div.addEventListener('click', () => {
            div.style.opacity = '0';
            div.style.transform = 'translateX(40px)';
            setTimeout(() => div.remove(), 300);
        });
        
        container.prepend(div);
        
        // Auto-cerrar después de 15 segundos
        setTimeout(() => {
            if (div && div.parentNode) {
                div.style.opacity = '0';
                div.style.transform = 'translateX(40px)';
                setTimeout(() => div.remove(), 500);
            }
        }, 15000);
    }
    
    // ============================================
    // FUNCIÓN PRINCIPAL DE VERIFICACIÓN
    // ============================================
    function verificarYEjecutarAlerta() {
        const horaPeru = getHoraPeru();
        const { esHora, horario, fecha } = esHoraDeAlerta(horaPeru);
        
        // Para debug - mostrar hora actual cada cierto tiempo
        if (!ultimaFechaVerificada || new Date().getSeconds() % 30 === 0) {
            console.log(`⏰ Hora Perú: ${horaPeru.hora}:${horaPeru.minuto}:${horaPeru.segundo} | Fecha: ${fecha}`);
            ultimaFechaVerificada = Date.now();
        }
        
        if (esHora && horario) {
            const horarioId = `${horario.hora}-${horario.minuto}`;
            
            if (!yaSeMostroAlerta(fecha, horarioId)) {
                console.log(`🔔 EJECUTANDO ALERTA: ${horario.nombre} a las ${horaPeru.hora}:${horaPeru.minuto}`);
                
                // Reproducir sonido
                reproducirSonidoCorte();
                
                // Mostrar alerta visual
                mostrarAlertaCorte(horario);
                
                // Marcar como mostrada para hoy
                marcarAlertaMostrada(fecha, horarioId);
            }
        }
    }
    
    // ============================================
    // INICIAR VERIFICACIÓN (cada 10 segundos)
    // ============================================
    function iniciarVerificacion() {
        if (intervaloVerificacion) return;
        
        // Verificar inmediatamente al iniciar
        verificarYEjecutarAlerta();
        
        // Configurar intervalo cada 10 segundos
        intervaloVerificacion = setInterval(verificarYEjecutarAlerta, 10000);
        
        console.log("⏰ Sistema de alerta de corte de comentarios iniciado");
        console.log("   Horarios programados:");
        HORARIOS.forEach(h => {
            console.log(`   - ${h.nombre}`);
        });
    }
    
    // ============================================
    // FUNCIONES PÚBLICAS PARA DEBUG
    // ============================================
    window.probarAlertaCorte = function(horarioIndex = 0) {
        const horario = HORARIOS[horarioIndex];
        console.log(`🔔 Probando alerta: ${horario.nombre}`);
        reproducirSonidoCorte();
        mostrarAlertaCorte(horario);
    };
    
    window.verEstadoAlertasCorte = function() {
        console.log("Alertas mostradas hoy:", Array.from(alertaMostradaHoy));
        const horaPeru = getHoraPeru();
        console.log("Hora Perú actual:", `${horaPeru.hora}:${horaPeru.minuto}:${horaPeru.segundo}`);
    };
    
    // ============================================
    // INICIALIZAR
    // ============================================
    precargarSonido();
    iniciarVerificacion();
    
})();
// ============================================
// IA PARA CONSULTAR EL DASHBOARD
// Comandos en lenguaje natural simple
// ============================================

(function() {
    // ============================================
    // DATOS A LOS QUE LA IA TIENE ACCESO
    // ============================================
    
    function getTickets() {
        return window.globalTickets || [];
    }
    
    // ============================================
    // FUNCIONES DE CONSULTA
    // ============================================
    
    // Obtener fecha actual formateada
    function getFechaActual() {
        const hoy = new Date();
        return hoy.toISOString().split('T')[0];
    }
    
    function getFechaAyer() {
        const ayer = new Date();
        ayer.setDate(ayer.getDate() - 1);
        return ayer.toISOString().split('T')[0];
    }
    
    function getFechaInicioSemana() {
        const hoy = new Date();
        const diaSemana = hoy.getDay();
        const inicio = new Date(hoy);
        inicio.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
        return inicio.toISOString().split('T')[0];
    }
    
    // ============================================
    // CONSULTAS DISPONIBLES
    // ============================================
    
    const CONSULTAS = {
        // Tickets de hoy
        "tickets hoy": () => {
            const fecha = getFechaActual();
            const tickets = getTickets().filter(t => 
                (t.creation || '').split(' ')[0] === fecha
            );
            return {
                tipo: "lista",
                titulo: `📅 Tickets creados hoy (${fecha})`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets`
            };
        },
        
        // Tickets de ayer
        "tickets ayer": () => {
            const fecha = getFechaAyer();
            const tickets = getTickets().filter(t => 
                (t.creation || '').split(' ')[0] === fecha
            );
            return {
                tipo: "lista",
                titulo: `📅 Tickets creados ayer (${fecha})`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets`
            };
        },
        
        // Tickets de esta semana
        "tickets esta semana": () => {
            const fechaInicio = getFechaInicioSemana();
            const tickets = getTickets().filter(t => {
                const fechaTicket = (t.creation || '').split(' ')[0];
                return fechaTicket >= fechaInicio;
            });
            return {
                tipo: "lista",
                titulo: `📅 Tickets de esta semana (desde ${fechaInicio})`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets`
            };
        },
        
        // Tickets críticos
        "tickets criticos": () => {
            const tickets = getTickets().filter(t => 
                t.complejidad === "3" || t.complejidad === "Alta" || t.estado === "Crítico"
            );
            return {
                tipo: "lista",
                titulo: `⚠️ Tickets Críticos`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets críticos`
            };
        },
        
        // Tickets resueltos hoy
        "resueltos hoy": () => {
            const fecha = getFechaActual();
            const tickets = getTickets().filter(t => 
                (t.estado === 'Resuelto' || t.estado === 'Cerrado') &&
                (t.fecha_resuelto || '').split(' ')[0] === fecha
            );
            return {
                tipo: "lista",
                titulo: `✅ Tickets resueltos hoy (${fecha})`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets resueltos`
            };
        },
        
        // Tickets pendientes (sin tarea)
        "tickets pendientes": () => {
            const tickets = getTickets().filter(t => 
                (!t.codigo_tarea || t.codigo_tarea === '') && 
                t.estado !== 'Resuelto' && t.estado !== 'Cerrado'
            );
            return {
                tipo: "lista",
                titulo: `⏳ Tickets Pendientes (sin tarea asignada)`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets pendientes`
            };
        },
        
        // Tickets por gestor (dinámico)
        "tickets de @": (nombre) => {
            const nombreLimpio = nombre.toLowerCase().replace('@', '');
            const tickets = getTickets().filter(t => {
                let gestor = (t.gestor || '').toLowerCase();
                if (!gestor && t._assign) {
                    if (typeof t._assign === 'string') {
                        gestor = t._assign.toLowerCase();
                    } else if (Array.isArray(t._assign)) {
                        gestor = t._assign[0].toLowerCase();
                    }
                }
                return gestor.includes(nombreLimpio);
            });
            return {
                tipo: "lista",
                titulo: `👤 Tickets de ${nombreLimpio}`,
                tickets: tickets,
                resumen: `Total: ${tickets.length} tickets asignados`
            };
        },
        
        // Resumen general
        "resumen": () => {
            const tickets = getTickets();
            const hoy = getFechaActual();
            const abiertos = tickets.filter(t => t.estado === 'Abierto').length;
            const revisando = tickets.filter(t => t.estado === 'Revisando').length;
            const pendientesConf = tickets.filter(t => t.estado === 'Pendiente de Confirmacion').length;
            const pendientesInfo = tickets.filter(t => t.estado === 'Pendiente de Informacion').length;
            const resueltos = tickets.filter(t => t.estado === 'Resuelto').length;
            const cerrados = tickets.filter(t => t.estado === 'Cerrado').length;
            const nuevosHoy = tickets.filter(t => (t.creation || '').split(' ')[0] === hoy).length;
            
            return {
                tipo: "resumen",
                titulo: "📊 RESUMEN GENERAL DEL DASHBOARD",
                data: {
                    total: tickets.length,
                    abiertos,
                    revisando,
                    pendientesConf,
                    pendientesInfo,
                    resueltos,
                    cerrados,
                    nuevosHoy
                },
                texto: `Total de tickets: ${tickets.length}\n` +
                       `🟢 Abiertos: ${abiertos}\n` +
                       `🟡 Revisando: ${revisando}\n` +
                       `🟣 Pend. Confirmación: ${pendientesConf}\n` +
                       `🔴 Pend. Información: ${pendientesInfo}\n` +
                       `✅ Resueltos: ${resueltos}\n` +
                       `📦 Cerrados: ${cerrados}\n` +
                       `✨ Nuevos hoy: ${nuevosHoy}`
            };
        }
    };
    
    // ============================================
    // PARSER DE COMANDOS
    // ============================================
    
    function procesarComando(texto) {
        const comando = texto.toLowerCase().trim();
        
        // Verificar comandos exactos
        if (CONSULTAS[comando]) {
            return CONSULTAS[comando]();
        }
        
        // Verificar "tickets de [nombre]"
        if (comando.startsWith("tickets de ")) {
            const nombre = comando.replace("tickets de ", "").trim();
            return CONSULTAS["tickets de @"](nombre);
        }
        
        if (comando.startsWith("tickets ")) {
            const nombre = comando.replace("tickets ", "").trim();
            return CONSULTAS["tickets de @"](nombre);
        }
        
        // No se entendió el comando
        return {
            tipo: "error",
            titulo: "❌ No entendí tu consulta",
            texto: "Comandos disponibles:\n" +
                   "• tickets hoy\n" +
                   "• tickets ayer\n" +
                   "• tickets esta semana\n" +
                   "• tickets criticos\n" +
                   "• resueltos hoy\n" +
                   "• tickets pendientes\n" +
                   "• tickets de [nombre]\n" +
                   "• resumen"
        };
    }
    
    // ============================================
    // MOSTRAR RESULTADO EN EL DASHBOARD
    // ============================================
    
    function mostrarResultadoIA(resultado) {
        // Crear o conseguir el contenedor de resultados de IA
        let container = document.getElementById('ia-resultados-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'ia-resultados-container';
            container.style.position = 'fixed';
            container.style.bottom = '20px';
            container.style.right = '20px';
            container.style.width = '400px';
            container.style.maxHeight = '500px';
            container.style.zIndex = '9999';
            container.style.overflowY = 'auto';
            document.body.appendChild(container);
        }
        
        const card = document.createElement('div');
        card.className = 'glass';
        card.style.marginBottom = '10px';
        card.style.padding = '15px';
        card.style.borderLeft = `4px solid ${resultado.tipo === 'error' ? '#ef4444' : '#4ade80'}`;
        
        let contenido = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong style="color: ${resultado.tipo === 'error' ? '#ef4444' : '#4ade80'}">🤖 IA Dashboard</strong>
                <button onclick="this.parentElement.parentElement.remove()" style="background:none; border:none; color:#94a3b8; cursor:pointer;">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div style="font-size: 0.9rem; margin-bottom: 10px;">${resultado.titulo}</div>
        `;
        
        if (resultado.tipo === 'lista' && resultado.tickets) {
            if (resultado.tickets.length === 0) {
                contenido += `<div style="color: #64748b; padding: 20px; text-align: center;">No hay tickets que coincidan</div>`;
            } else {
                contenido += `<div style="font-size: 0.7rem; color: #64748b; margin-bottom: 10px;">${resultado.resumen}</div>`;
                contenido += `<div style="max-height: 300px; overflow-y: auto;">`;
                resultado.tickets.slice(0, 15).forEach(t => {
                    contenido += `
                        <div style="padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor:pointer;" 
                             onclick="verDetalle('${t.name}')">
                            <div style="font-weight:bold; color:#60a5fa;">${t.name}</div>
                            <div style="font-size:0.7rem; color:#94a3b8;">${t.asunto || 'Sin asunto'} | ${t.estado}</div>
                        </div>
                    `;
                });
                if (resultado.tickets.length > 15) {
                    contenido += `<div style="padding: 8px; text-align: center; color: #64748b; font-size:0.7rem;">... y ${resultado.tickets.length - 15} más</div>`;
                }
                contenido += `</div>`;
            }
        } else if (resultado.tipo === 'resumen') {
            contenido += `
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 10px;">
                    <div style="background: rgba(59,130,246,0.1); padding: 8px; border-radius: 8px;">
                        <div style="font-size:0.6rem; color:#64748b;">Total</div>
                        <div style="font-size:1.2rem; font-weight:bold;">${resultado.data.total}</div>
                    </div>
                    <div style="background: rgba(34,197,94,0.1); padding: 8px; border-radius: 8px;">
                        <div style="font-size:0.6rem; color:#64748b;">Nuevos hoy</div>
                        <div style="font-size:1.2rem; font-weight:bold; color:#4ade80;">${resultado.data.nuevosHoy}</div>
                    </div>
                    <div style="background: rgba(245,158,11,0.1); padding: 8px; border-radius: 8px;">
                        <div style="font-size:0.6rem; color:#64748b;">Revisando</div>
                        <div style="font-size:1.2rem; font-weight:bold; color:#f59e0b;">${resultado.data.revisando}</div>
                    </div>
                    <div style="background: rgba(239,68,68,0.1); padding: 8px; border-radius: 8px;">
                        <div style="font-size:0.6rem; color:#64748b;">Pendientes Info</div>
                        <div style="font-size:1.2rem; font-weight:bold; color:#ef4444;">${resultado.data.pendientesInfo}</div>
                    </div>
                </div>
            `;
        } else {
            contenido += `<div style="white-space: pre-wrap; font-size:0.8rem;">${resultado.texto}</div>`;
        }
        
        card.innerHTML = contenido;
        container.prepend(card);
        
        // Auto-cerrar después de 30 segundos
        setTimeout(() => {
            if (card && card.parentNode) {
                card.style.opacity = '0';
                card.style.transform = 'translateX(20px)';
                setTimeout(() => card.remove(), 300);
            }
        }, 30000);
    }
    
    // ============================================
    // INTERFAZ DE USUARIO (Input flotante)
    // ============================================
    
    function crearInputIA() {
        // Verificar si ya existe
        if (document.getElementById('ia-input-container')) return;
        
        const container = document.createElement('div');
        container.id = 'ia-input-container';
        container.style.position = 'fixed';
        container.style.bottom = '20px';
        container.style.right = '20px';
        container.style.zIndex = '9998';
        container.style.display = 'flex';
        container.style.gap = '8px';
        container.style.alignItems = 'center';
        
        container.innerHTML = `
            <div class="glass" style="display: flex; align-items: center; padding: 5px; background: rgba(15, 23, 42, 0.95);">
                <i class="fa-solid fa-robot" style="color: #4ade80; margin-left: 10px;"></i>
                <input type="text" id="ia-query" placeholder="Pregúntame algo... ej: resumen, tickets hoy" 
                       style="background: none; border: none; padding: 10px; width: 250px; color: white; outline: none;">
                <button id="ia-enviar" style="background: #3b82f6; border: none; padding: 8px 12px; border-radius: 8px; color: white; cursor: pointer;">
                    <i class="fa-solid fa-paper-plane"></i>
                </button>
                <button id="ia-cerrar" style="background: none; border: none; color: #94a3b8; cursor: pointer; padding: 8px;">
                    <i class="fa-solid fa-times"></i>
                </button>
            </div>
        `;
        
        document.body.appendChild(container);
        
        // Eventos
        document.getElementById('ia-enviar').addEventListener('click', () => {
            const query = document.getElementById('ia-query').value;
            if (query.trim()) {
                const resultado = procesarComando(query);
                mostrarResultadoIA(resultado);
                document.getElementById('ia-query').value = '';
            }
        });
        
        document.getElementById('ia-query').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('ia-enviar').click();
            }
        });
        
        document.getElementById('ia-cerrar').addEventListener('click', () => {
            container.style.display = 'none';
        });
    }
    
    // ============================================
    // FUNCIONES GLOBALES PARA LA IA
    // ============================================
    
    window.preguntarIA = function(comando) {
        const resultado = procesarComando(comando);
        mostrarResultadoIA(resultado);
        return resultado;
    };
    
    // Inicializar cuando el DOM esté listo
    document.addEventListener('DOMContentLoaded', () => {
        crearInputIA();
        console.log("🤖 IA del Dashboard iniciada");
        console.log("   Comandos disponibles: resumen, tickets hoy, tickets de carlosp, etc.");
    });
    
})();
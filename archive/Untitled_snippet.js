// alertas.js - Sistema Global de Notificaciones Persistentes
(function() {
    let ticketsVistos = new Set();
    let recordatorioInterval = null;

    // 1. Función para mostrar la notificación física en pantalla
    function dispararAlertaVisual(ticket) {
        const container = document.getElementById('notification-container');
        if (!container) return;

        const alerta = document.createElement('div');
        alerta.className = 'notification-glass';
        alerta.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <strong style="color: #4ade80; font-size: 0.85rem;">
                        <i class="fa-solid fa-bell-exclamation"></i> NUEVA INCIDENCIA
                    </strong>
                    <span style="font-size: 0.7rem; opacity: 0.6;">${ticket.name}</span>
                </div>
                <div style="font-weight: 500; font-size: 0.9rem; color: #fff; margin-top: 5px;">
                    ${ticket.asunto || 'Sin Asunto'}
                </div>
                <div style="font-size: 0.75rem; color: #cbd5e1; margin-top: 2px;">
                    Estado: <span style="color: #f87171;">${ticket.estado}</span>
                </div>
            </div>
        `;

        container.appendChild(alerta);

        // Se elimina sola después de 12 segundos para no llenar la pantalla
        setTimeout(() => {
            alerta.style.opacity = '0';
            alerta.style.transform = 'translateX(20px)';
            alerta.style.transition = 'all 0.5s ease';
            setTimeout(() => alerta.remove(), 500);
        }, 12000);
    }

    // 2. Función principal que analiza los tickets
    window.gestionarAlertasGlobales = function(tickets) {
        if (!tickets || !Array.isArray(tickets)) return;

        // Filtramos solo los que están en estado "Abierto"
        const ticketsAbiertos = tickets.filter(t => t.estado === 'Abierto');

        // A. Detectar nuevos para la primera alerta
        ticketsAbiertos.forEach(ticket => {
            if (!ticketsVistos.has(ticket.name)) {
                dispararAlertaVisual(ticket);
                ticketsVistos.add(ticket.name);
            }
        });

        // B. Gestionar el recordatorio de 3 minutos
        if (ticketsAbiertos.length > 0) {
            if (!recordatorioInterval) {
                console.log("Iniciando ciclo de recordatorio (3 min)");
                recordatorioInterval = setInterval(() => {
                    // Re-notificar todos los que sigan abiertos cada 3 min
                    ticketsAbiertos.forEach(t => dispararAlertaVisual(t));
                }, 180000); // 180,000ms = 3 minutos
            }
        } else {
            // Si ya no hay abiertos, matamos el recordatorio
            if (recordatorioInterval) {
                clearInterval(recordatorioInterval);
                recordatorioInterval = null;
                console.log("Recordatorio detenido: No hay tickets abiertos.");
            }
        }
    };
})();
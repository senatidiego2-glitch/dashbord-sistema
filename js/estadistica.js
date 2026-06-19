(function() {
    'use strict';

    let compChartInstance = null;
    const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    // Cargar tickets históricos al iniciar
    async function cargarTicketsHistoricos() {
        console.log("🔄 Cargando tickets históricos...");
        try {
            const response = await fetch('/api/remoto/estadistica-personal');
            const result = await response.json();
            if (result.ok) {
                window.ticketsHistoricos = result.incidencias;
                console.log(`✅ Tickets históricos cargados: ${window.ticketsHistoricos.length}`);
                return true;
            } else {
                console.error("Error en la respuesta del servidor:", result.error);
            }
        } catch (error) {
            console.error("Error cargando tickets históricos:", error);
        }
        return false;
    }

    async function initEstadistica() {
        const view = document.getElementById('estadistica-view');
        if (!view) return;

        setupListeners();
        
        // Cargar datos antes de renderizar
        await cargarTicketsHistoricos();
        renderComparativeChart();
    }

    function setupListeners() {
        document.getElementById('btnActualizarEst')?.addEventListener('click', renderComparativeChart);
        document.getElementById('estAnio')?.addEventListener('change', renderComparativeChart);
        document.getElementById('chkSoporteSistemas')?.addEventListener('change', renderComparativeChart);
        document.getElementById('chkSoporteRemoto')?.addEventListener('change', renderComparativeChart);
    }

    function diagnosticarDatosGrafico() {
        console.log("=== DIAGNÓSTICO ESTADÍSTICA ===");
        console.log("Tickets Sistemas (globalTickets):", window.globalTickets?.length);
        console.log("Tickets Remoto (ticketsHistoricos):", window.ticketsHistoricos?.length);
    }

    function renderComparativeChart() {
        // --- CÓDIGO DE DIAGNÓSTICO ---
        console.log("Sistemas tickets:", window.globalTickets?.length);
        console.log("Remoto tickets:", window.ticketsHistoricos?.length);

        // Agrupar por mes
        const sistemasPorMes = new Array(12).fill(0);
        const remotoPorMes = new Array(12).fill(0);

        window.globalTickets?.forEach(t => {
            const fecha = t.creation || t.created_at;
            if (fecha) {
                const mes = new Date(fecha).getMonth();
                sistemasPorMes[mes]++;
            }
        });

        window.ticketsHistoricos?.forEach(t => {
            const fecha = t.creation || t.created_at;
            if (fecha) {
                const mes = new Date(fecha).getMonth();
                remotoPorMes[mes]++;
            }
        });

        console.log("Sistemas por mes:", sistemasPorMes);
        console.log("Remoto por mes:", remotoPorMes);
        // --- FIN DIAGNÓSTICO ---

        diagnosticarDatosGrafico();
        const ctx = document.getElementById('chartComparativo');
        if (!ctx) return;

        const selectedYear = parseInt(document.getElementById('estAnio').value);
        const showSistemas = document.getElementById('chkSoporteSistemas').checked;
        const showRemoto = document.getElementById('chkSoporteRemoto').checked;

        // 1. Preparar datos de Soporte Sistemas (globalTickets)
        const sistemasData = new Array(12).fill(0);
        const sistemasTicketsByMonth = Array.from({ length: 12 }, () => []);
        
        if (showSistemas && window.globalTickets) {
            window.globalTickets.forEach(t => {
                const dateStr = t.creation;
                if (!dateStr) return;
                
                // Formato: "2026-06-11 14:30:00"
                const [datePart] = dateStr.split(' ');
                const [y, m, d] = datePart.split('-').map(Number);
                
                if (y === selectedYear) {
                    // Filtrar por tipo (Problema o Incidencia)
                    const type = (t.issue_type || '').toLowerCase();
                    if (type.includes('problema') || type.includes('incidencia')) {
                        sistemasData[m - 1]++;
                        sistemasTicketsByMonth[m - 1].push(t);
                    }
                }
            });
        }

        // 2. Preparar datos de Soporte Remoto (ticketsHistoricos)
        const remotoData = new Array(12).fill(0);
        const remotoTicketsByMonth = Array.from({ length: 12 }, () => []);

        if (showRemoto && window.ticketsHistoricos) {
            window.ticketsHistoricos.forEach(t => {
                const dateStr = t.creation;
                if (!dateStr) return;

                const [datePart] = dateStr.split(' ');
                const [y, m, d] = datePart.split('-').map(Number);

                if (y === selectedYear) {
                    remotoData[m - 1]++;
                    remotoTicketsByMonth[m - 1].push(t);
                }
            });
        }

        // 3. Destruir instancia previa si existe
        if (compChartInstance) compChartInstance.destroy();

        // 4. Crear el Gráfico
        compChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: MONTHS,
                datasets: [
                    {
                        label: 'Soporte Sistemas',
                        data: sistemasData,
                        backgroundColor: '#3b82f6',
                        borderColor: '#2563eb',
                        borderWidth: 1,
                        borderRadius: 5,
                        hidden: !showSistemas
                    },
                    {
                        label: 'Soporte Remoto',
                        data: remotoData,
                        backgroundColor: '#22c55e',
                        borderColor: '#16a34a',
                        borderWidth: 1,
                        borderRadius: 5,
                        hidden: !showRemoto
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: '#e2e8f0', font: { family: 'Inter', size: 12 } }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#fff',
                        bodyColor: '#94a3b8',
                        padding: 12,
                        cornerRadius: 8,
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255,255,255,0.05)' },
                        ticks: { color: '#94a3b8', font: { size: 11 } }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8', font: { size: 11 } }
                    }
                },
                onClick: (event, elements) => {
                    if (elements.length > 0) {
                        const { datasetIndex, index } = elements[0];
                        const monthName = MONTHS[index];
                        const typeLabel = compChartInstance.data.datasets[datasetIndex].label;
                        const tickets = datasetIndex === 0 ? sistemasTicketsByMonth[index] : remotoTicketsByMonth[index];
                        
                        showDetailModal(monthName, typeLabel, tickets);
                    }
                }
            }
        });
    }

    function showDetailModal(month, type, tickets) {
        const modal = document.getElementById('incidenciaModal');
        const title = document.getElementById('modalTitle');
        const body = document.getElementById('modalBodyContent');
        
        if (!modal || !body) return;

        title.innerHTML = `<i class="fa-solid fa-list-check"></i> Detalle: ${type} - ${month}`;
        
        if (!tickets || tickets.length === 0) {
            body.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 40px;">No hay tickets para este período.</p>';
        } else {
            let html = `
            <div style="max-height: 500px; overflow-y: auto;">
                <table class="tickets-table" style="width: 100%;">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Asunto</th>
                            <th>Estado</th>
                            <th>Fecha</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tickets.map(t => `
                            <tr>
                                <td><b>#${t.name}</b></td>
                                <td style="font-size: 0.85rem;">${(t.subject || t.description || 'Sin asunto').substring(0, 80)}...</td>
                                <td><span class="badge-${(t.status || 'open').toLowerCase()}">${t.status}</span></td>
                                <td style="font-size: 0.8rem; color: #94a3b8;">${t.creation.split(' ')[0]}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div style="margin-top: 15px; text-align: right; color: #64748b; font-size: 0.8rem;">
                Total: ${tickets.length} registros
            </div>
            `;
            body.innerHTML = html;
        }

        modal.classList.add('active');
    }

    // Exportar para que se llame desde script.js al cambiar de vista
    window.initEstadistica = initEstadistica;

})();

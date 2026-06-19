Chart.register(ChartDataLabels);

function diagnosticarDatosGrafico() {
    console.log("=== DIAGNÓSTICO GRÁFICO ===");
    console.log("Tickets Sistemas (globalTickets):", window.globalTickets?.length);
}

function renderReportsChart() {
    diagnosticarDatosGrafico();
    if (!globalTickets) return;

    const filterDateFrom = document.getElementById('reportDateFrom')?.value || '';
    const filterDateTo = document.getElementById('reportDateTo')?.value || '';
    const filterState = document.getElementById('reportStateFilter')?.value || 'Todos los estados';
    
    // Fecha mínima fija: 01/01/2026
    const fechaMinima = new Date("2026-01-01T00:00:00").getTime();

    const rTickets = globalTickets.filter(t => {
        if (!t.creation) return false;

        const tDateStr = t.creation.split(' ')[0];
        const tTime = new Date(tDateStr + "T00:00:00").getTime();

        // Filtro por fecha mínima (01/01/2026)
        if (tTime < fechaMinima) return false;
        
        // Filtro por fecha desde específica (si se seleccionó)
        if (filterDateFrom && tDateStr < filterDateFrom) return false;
        
        // Filtro por fecha hasta específica (si se seleccionó)
        if (filterDateTo && tDateStr > filterDateTo) return false;
        
        // Filtro por tipo
        if (t.tipo_de_problema === 'Redes') return false;
        
        // Filtro por estado
        if (filterState !== 'Todos los estados' && t.estado !== filterState) return false;

        return true;
    });

    const totalCount = rTickets.length;

    const stats = {};
    rTickets.forEach(t => {
        const tipo = t.tipo_de_problema || 'Otros';
        stats[tipo] = (stats[tipo] || 0) + 1;
    });

    const labels = Object.keys(stats);
    const values = Object.values(stats);

    const canvas = document.getElementById('typeChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (window.repsChartInst) {
        window.repsChartInst.destroy();
    }
    const barCanvas = document.getElementById('typeBarChart');
        if (!barCanvas) return;

        const barCtx = barCanvas.getContext('2d');

        if (window.typeBarChartInst) {
            window.typeBarChartInst.destroy();
        }

    const connectorPlugin = {
        id: 'connectorLinesAndLabels',
        afterDatasetsDraw(chart) {
            const { ctx } = chart;
            const meta = chart.getDatasetMeta(0);
            if (!meta?.data?.length) return;

            ctx.save();

            meta.data.forEach((arc, index) => {
                const value = values[index];
                if (!value) return;

                const label = labels[index];
                const percent = totalCount > 0 ? Math.round((value / totalCount) * 100) : 0;

                const angle = (arc.startAngle + arc.endAngle) / 2;
                const xCenter = arc.x;
                const yCenter = arc.y;
                const r = arc.outerRadius;

                const startX = xCenter + Math.cos(angle) * (r - 2);
                const startY = yCenter + Math.sin(angle) * (r - 2);

                const midX = xCenter + Math.cos(angle) * (r + 20);
                const midY = yCenter + Math.sin(angle) * (r + 20);

                const isRightSide = Math.cos(angle) >= 0;
                const endX = midX + (isRightSide ? 70 : -70);
                const endY = midY;

                // línea blanca
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(midX, midY);
                ctx.lineTo(endX, endY);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();

                // punto blanco
                ctx.beginPath();
                ctx.arc(startX, startY, 3.5, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();

                // texto
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 12px Inter, sans-serif';
                ctx.textAlign = isRightSide ? 'left' : 'right';
                ctx.textBaseline = 'middle';

                const text = `${label}: ${percent}% | ${value}`;
                ctx.fillText(text, endX + (isRightSide ? 6 : -6), endY);
            });

            ctx.restore();
        }
    };


    window.typeBarChartInst = new Chart(barCtx, {
    type: 'bar',
    data: {
        labels,
        datasets: [{
            label: 'Cantidad de Incidencias',
            data: values,
            backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'],
            borderRadius: 8,
            borderSkipped: false
        }]
    },
    options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                datalabels: {
                    display: false
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#f8fafc',
                        font: {
                            weight: 'bold'
                        }
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8',
                        precision: 0
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.08)'
                    }
                }
            }
        }
    });
    const centerTextPlugin = {
        id: 'centerText',
        afterDraw(chart) {
            const { ctx } = chart;
            const meta = chart.getDatasetMeta(0);
            if (!meta?.data?.length) return;

            const arc = meta.data[0];
            const x = arc.x;
            const y = arc.y;

            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffffff';

            ctx.font = 'bold 16px Inter, sans-serif';
            ctx.fillText('Total:', x, y - 10);

            ctx.font = 'bold 20px Inter, sans-serif';
            ctx.fillText(String(totalCount), x, y + 16);  // 👈 totalCount se actualiza

            ctx.restore();
        }
    };

    window.repsChartInst = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 2,
                borderColor: '#0f172a',
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: 30,
                    right: 40,
                    bottom: 30,
                    left: 40
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                datalabels: {
                    display: false
                }
            },
            cutout: '68%'
        },
        plugins: [
            ChartDataLabels,
            connectorPlugin,
            centerTextPlugin
        ]
    });
}

document.getElementById('reportDateFilter')?.addEventListener('change', renderReportsChart);
document.getElementById('reportStateFilter')?.addEventListener('change', renderReportsChart);

const supportStaff = [
  { nombre: 'Diego Ccallo', dni: '73445951', owner: 'diegof@overskull.pe' },
  { nombre: 'Leonardo Kevin', dni: '78945612', owner: 'leonardo@overskull.pe' },
  { nombre: 'Joaquin Olivares', dni: '78945612', owner: 'joaquinoc@overskull.pe' },
  { nombre: 'Josehp Carbajal', dni: '12345678', owner: 'jhoseph@overskull.pe' },
  { nombre: 'Angel Huarcaya', dni: '12345678', owner: 'angel@overskull.pe' },
  { nombre: 'Cristian Soporte', dni: '12345678', owner: 'cristhianj@overskull.pe' },
  { nombre: 'Rafael Soporte', dni: '12345678', owner: 'andrefh@overskull.pe' }
];
window.supportStaff = supportStaff;

const otrosPerson = { nombre: 'Otros', dni: '', owner: '__otros__' };
let selectedSupportPerson = null;



/**
 * Fuente de Verdad Única: Conversión Estructurada a Epoch Time (UTC Neutral)
 * Garantiza consistencia absoluta independientemente de la zona horaria del cliente.
 */
function getERPEpochTime(raw) {
    if (!raw) return 0;
    
    // 1. Normalización y Segmentación Primaria
    const s = String(raw).trim().replace(/\//g, '-');
    const [datePart, timePart] = s.split(' ');
    
    // 2. Parsing de Fecha (YYYY-MM-DD)
    const dParts = datePart.split('-');
    if (dParts.length < 3) return 0;
    const year = parseInt(dParts[0], 10);
    const month = parseInt(dParts[1], 10) - 1;
    const day = parseInt(dParts[2], 10);
    
    // 3. Parsing de Hora y Milisegundos
    let hour = 0, min = 0, sec = 0, ms = 0;
    if (timePart) {
        const [hms, sub] = timePart.split('.');
        const tParts = hms.split(':');
        hour = parseInt(tParts[0], 10) || 0;
        min = parseInt(tParts[1], 10) || 0;
        sec = parseInt(tParts[2], 10) || 0;
        if (sub) ms = parseInt(sub.substring(0, 3).padEnd(3, '0'), 10);
    }
    
    // 4. Retorno de Timestamp Numérico Puro (Agnóstico al Entorno)
    return Date.UTC(year, month, day, hour, min, sec, ms);
}

function getSupportDateFrom() {
    const value = document.getElementById('supportDateFrom')?.value;
    if (!value) return getERPEpochTime('2026-01-01 00:00:00');
    return getERPEpochTime(value + ' 00:00:00');
}

function getSupportDateTo() {
    const value = document.getElementById('supportDateTo')?.value;
    if (!value) return getERPEpochTime('2099-12-31 23:59:59'); // Futuro lejano si no hay filtro
    return getERPEpochTime(value + ' 23:59:59.999');
}

function getTicketCreationDate(ticket) {
    const raw = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
    return getERPEpochTime(raw);
}

function getTicketCloseDate(ticket) {
    const raw = ticket.fecha_cierre || ticket.closed_at || ticket.resolved_at || ticket.fecha_resolucion || ticket.fecha_solucion || ticket.fecha_resuelto;
    return getERPEpochTime(raw);
}



function isActiveState(estado = '') {
    const s = normalizeText(estado);
    return [
        'abierto',
        'revisando',
        'pendiente de confirmacion',
        'pendiente de informacion'
    ].includes(s);
}

function isResolvedState(estado = '') {
    const s = normalizeText(estado);
    return ['resuelto', 'cerrado'].includes(s);
}

function diffDays(dateA, dateB) {
    return Math.max(0, Math.floor((dateB - dateA) / (1000 * 60 * 60 * 24)));
}

function average(list) {
    if (!list.length) return 0;
    return list.reduce((sum, n) => sum + n, 0) / list.length;
}

function getTicketAssignedEmails(ticket) {
    if (!ticket) return [];

    const emails = new Set();
    const addText = (value) => {
        if (value === undefined || value === null) return;
        if (typeof value === 'object') {
            if (Array.isArray(value)) {
                value.forEach(item => addText(item));
                return;
            }
            Object.values(value).forEach(item => addText(item));
            return;
        }

        const text = String(value).trim();
        if (!text) return;

        // Extraer emails de cualquier texto, ignorando números luego del .pe
        const regex = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
        const matches = text.match(regex);
        if (matches) {
            matches.forEach(match => emails.add(normalizeText(match)));
        }

        // También extraer solo el valor antes del primer número tras la extensión
        const emailWithDigits = text.match(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})(?=\d)/g);
        if (emailWithDigits) {
            emailWithDigits.forEach(match => emails.add(normalizeText(match)));
        }

        // Buscar coincidencias con los nombres de soporte si no se encontró un email
        supportStaff.forEach(person => {
            if (normalizeText(text).includes(normalizeText(person.nombre))) {
                emails.add(normalizeText(person.owner));
            }
        });
    };

    const addEmailField = (value) => {
        if (value === undefined || value === null) return;
        if (Array.isArray(value)) {
            value.forEach(item => addText(item));
            return;
        }
        addText(value);
    };

    addEmailField(ticket._assign);
    addEmailField(ticket.gestor);
    addEmailField(ticket.owner);
    addEmailField(ticket.assigned_to);
    addEmailField(ticket.responsible);
    addEmailField(ticket.email);
    addEmailField(ticket.usuario);
    addEmailField(ticket.asignado);
    addEmailField(ticket.assigned);
    addEmailField(ticket.assigned_to_name);
    addEmailField(ticket.asignado_a);

    return Array.from(emails);
}

function getSupportTicketsByPerson(person) {
    if (!person || !window.globalTickets || !Array.isArray(window.globalTickets)) return [];

    const dateFrom = getSupportDateFrom();
    const dateTo = getSupportDateTo();
    const expectedOwner = normalizeText(person.owner || '');

    console.log(`🔍 Buscando tickets para ${person.nombre} (${expectedOwner})`);
    console.log(`   📅 Rango de fechas: ${dateFrom} → ${dateTo || 'actual'}`);

    const ticketsFiltrados = window.globalTickets.filter(ticket => {
        const created = getTicketCreationDate(ticket);
        if (!created) {
            console.log(`   ⚠️ Ticket ${ticket.name} sin fecha de creación`);
            return false;
        }
        
        // 🔥 COMPARACIÓN CORRECTA DE FECHAS
        if (created < dateFrom) {
            return false;
        }
        if (dateTo && created > dateTo) {
            return false;
        }

        const assignedEmails = getTicketAssignedEmails(ticket);
        const esDePersona = assignedEmails.includes(expectedOwner);
        
        if (esDePersona) {
            const safeC = safeDate(created);
            const dateStr = safeC ? safeC.toISOString().split('T')[0] : 'Fecha inválida';
            console.log(`   ✅ Ticket ${ticket.name} - Fecha: ${dateStr}`);
        }
        
        return esDePersona;
    });

    console.log(`   📊 Total tickets encontrados: ${ticketsFiltrados.length}`);
    return ticketsFiltrados;
}

function safeDate(value) {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

function getOtherTickets() {
    if (!window.globalTickets || !Array.isArray(window.globalTickets)) return [];
    
    const dateFrom = getSupportDateFrom();
    const dateTo = getSupportDateTo();
    const staffOwners = supportStaff.map(p => normalizeText(p.owner));
    
    return window.globalTickets.filter(ticket => {
        const createdRaw = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
        const created = safeDate(createdRaw);
        
        if (!created) return false;
        if (created.getTime() < dateFrom) return false;
        if (dateTo && created.getTime() > dateTo) return false;
        
        const assignedEmails = getTicketAssignedEmails(ticket);
        if (assignedEmails.length === 0) return true;
        
        const esDeStaff = assignedEmails.some(email => staffOwners.includes(normalizeText(email)));
        return !esDeStaff;
    });
}

function getAllTickets() {
    if (!window.globalTickets || !Array.isArray(window.globalTickets)) return [];
    
    const dateFrom = getSupportDateFrom();
    const dateTo = getSupportDateTo();
    
    return window.globalTickets.filter(ticket => {
        const created = getTicketCreationDate(ticket);
        if (!created) return false;
        if (created < dateFrom) return false;
        if (dateTo && created > dateTo) return false;
        return true;
    });
}

function calculateSupportMetrics(person) {
    const tickets = person?.owner === '__otros__' ? getOtherTickets() 
                      : person ? getSupportTicketsByPerson(person) 
                      : getAllTickets();
    
    // Filtrar todos los estados excepto 'cancelado' o 'anulado'
    const ticketsFiltradosPorEstado = tickets.filter(t => {
        const estado = normalizeText(t.estado);
        return estado !== 'cancelado' && estado !== 'anulado';
    });

    const now = new Date();

    const resolvedTickets = ticketsFiltradosPorEstado.filter(t => isResolvedState(t.estado));
    const pendingTickets = ticketsFiltradosPorEstado.filter(t => isActiveState(t.estado));

    const criticalTickets = ticketsFiltradosPorEstado.filter(t => {
        const created = getTicketCreationDate(t);
        return created && isActiveState(t.estado) && diffDays(created, now) > 3;
    });

    const overdueTickets = ticketsFiltradosPorEstado.filter(t => {
        const created = getTicketCreationDate(t);
        return created && isActiveState(t.estado) && diffDays(created, now) > 5;
    });

    const resolveTimes = resolvedTickets
        .map(t => {
            const created = getTicketCreationDate(t);
            const closed = getTicketCloseDate(t);
            if (!created || !closed) return null;
            return diffDays(created, closed);
        })
        .filter(v => v !== null);

    return {
        total: ticketsFiltradosPorEstado.length,
        resolved: resolvedTickets.length,
        pending: pendingTickets.length,
        critical: criticalTickets.length,
        overdue: overdueTickets.length,
        avgResolveDays: average(resolveTimes),
        tickets: ticketsFiltradosPorEstado
    };
}

function renderSupportStaffCards() {
    const container = document.getElementById('supportStaffCards');
    if (!container) return;

    const allPeople = [...supportStaff];
    const otrosMetrics = calculateSupportMetrics(otrosPerson);
    allPeople.push({ ...otrosPerson, totalTickets: otrosMetrics.total });

    const staffWithMetrics = allPeople.map(person => {
        const metrics = person.owner === '__otros__' ? otrosMetrics : calculateSupportMetrics(person);
        return { ...person, totalTickets: metrics.total };
    });

    staffWithMetrics.sort((a, b) => {
        if (a.owner === '__otros__') return 1;
        if (b.owner === '__otros__') return -1;
        return b.totalTickets - a.totalTickets;
    });

    container.innerHTML = staffWithMetrics.map((person, index) => `
        <div class="glass support-person-card ${person.owner === '__otros__' ? 'otros-card' : ''} ${selectedSupportPerson?.nombre === person.nombre ? 'active-support-card' : ''}" data-person="${person.nombre}">
            <div style="position: relative;">
                <div class="support-avatar" style="position: relative;">
                    ${person.owner !== '__otros__' ? `
                    <span class="ranking-number" style="
                        position: absolute;
                        top: -8px;
                        right: -8px;
                        background: ${index === 0 ? '#f59e0b' : index === 1 ? '#94a3b8' : index === 2 ? '#cd7f32' : '#3b82f6'};
                        color: white;
                        font-size: 0.65rem;
                        font-weight: bold;
                        width: 20px;
                        height: 20px;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                    ">${index + 1}</span>
                    ` : ''}
                    <i class="fa-solid ${person.owner === '__otros__' ? 'fa-users' : 'fa-headset'}"></i>
                </div>
            </div>
            <div style="flex: 1;">
                <h3 style="margin: 0 0 6px 0; display: flex; justify-content: space-between; align-items: center;">
                    ${person.nombre}
                    <span style="font-size: 0.7rem; background: ${person.owner === '__otros__' ? 'rgba(249, 115, 22, 0.15)' : 'rgba(59, 130, 246, 0.15)'}; padding: 2px 8px; border-radius: 12px; color: ${person.owner === '__otros__' ? '#fb923c' : '#60a5fa'};">
                        ${person.totalTickets} tickets
                    </span>
                </h3>
                <p style="margin: 0; color: var(--text-muted); font-size: 0.75rem;">
                    ${person.owner === '__otros__' ? 'Otros asignados en ERP' : `DNI: ${person.dni}`}
                </p>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.support-person-card').forEach(card => {
        card.addEventListener('click', () => {
            const selectedName = card.dataset.person;
            const person = supportStaff.find(p => p.nombre === selectedName) ||
                           (selectedName === 'Otros' ? otrosPerson : null);
            if (!person) return;

            selectedSupportPerson = person;
            renderSupportStaffCards();
            renderSupportPersonDetail(selectedSupportPerson);
        });
    });
}

function renderSupportPersonDetail(person) {
    const detail = document.getElementById('supportStaffDetail');
    if (!detail) return;

    if (!person) {
        const allTickets = getAllTickets();
        const completedTickets = allTickets.filter(t => {
            const estado = normalizeText(t.estado);
            return estado === 'resuelto' || estado === 'cerrado';
        });
        const uncompletedTickets = allTickets.filter(t => {
            const estado = normalizeText(t.estado);
            return estado !== 'resuelto' && estado !== 'cerrado';
        });
        const criticalTickets = allTickets.filter(t => {
            const created = getTicketCreationDate(t);
            return created && uncompletedTickets.includes(t) && diffDays(created, new Date()) > 3;
        });
        
        detail.innerHTML = `
            <div style="padding: 20px; text-align: center; color: var(--text-muted);">
                <i class="fa-solid fa-users" style="font-size: 3rem; margin-bottom: 15px; opacity: 0.5;"></i>
                <h3 style="color: var(--text-main); margin-bottom: 10px;">Seleccionar Personal</h3>
                <p style="margin-bottom: 20px;">Haz clic en un miembro del personal para ver sus estadísticas.</p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1 fr)); gap: 10px; margin-top: 20px;">
                    <div style="padding: 12px; background: rgba(59, 130, 246, 0.1); border-radius: 8px; border: 1px solid rgba(59, 130, 246, 0.2);">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #60a5fa;">${allTickets.length}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">Total Tickets</div>
                    </div>
                    <div style="padding: 12px; background: rgba(34, 197, 94, 0.1); border-radius: 8px; border: 1px solid rgba(34, 197, 94, 0.2);">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #4ade80;">${completedTickets.length}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">Resueltos</div>
                    </div>
                    <div style="padding: 12px; background: rgba(245, 158, 11, 0.1); border-radius: 8px; border: 1px solid rgba(245, 158, 11, 0.2);">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #fbbf24;">${uncompletedTickets.length}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">Pendientes</div>
                    </div>
                    <div style="padding: 12px; background: rgba(239, 68, 68, 0.1); border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.2);">
                        <div style="font-size: 1.5rem; font-weight: bold; color: #f87171;">${criticalTickets.length}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">Críticos</div>
                    </div>
                </div>
                <div style="margin-top: 20px; padding: 15px; background: rgba(34, 197, 94, 0.1); border-radius: 8px; font-size: 0.85rem; color: var(--text-muted); border-left: 4px solid #22c55e;">
                    <strong>Mostrando tickets resueltos del sistema (2026-01-01 a hoy):</strong><br>
                    • Tickets asignados resueltos (Diego, Leonardo, etc.)<br>
                    • Tickets sin asignar resueltos (Otros)
                </div>
            </div>
            
            <!-- Tabla completa de todos los tickets -->
            <div style="margin-top: 30px; border-radius: 12px; background: #0f172a; border: 1px solid rgba(255,255,255,0.08); overflow-x: auto;">
                <div style="padding: 16px; border-bottom: 1px solid rgba(255,255,255,0.05); background: rgba(255,255,255,0.02);">
                    <h4 style="color: #f1f5f9; font-size: 1rem; margin: 0;">
                        <i class="fa-solid fa-table"></i> Tabla de Tickets Resueltos (Todos los períodos)
                    </h4>
                    <div id="countResueltosLabel" style="font-size: 0.85rem; color: #94a3b8; margin-top: 4px;">
                        <!-- Se actualizará dinámicamente -->
                    </div>
                </div>
                <div style="padding: 20px;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="border-bottom: 2px solid rgba(255,255,255,0.1);">
                                <th style="text-align: left; padding: 12px; color: #94a3b8; font-size: 0.9rem;">ID</th>
                                <th style="text-align: left; padding: 12px; color: #94a3b8; font-size: 0.9rem;">Asunto</th>
                                <th style="text-align: left; padding: 12px; color: #94a3b8; font-size: 0.9rem;">Estado</th>
                                <th style="text-align: center; padding: 12px; color: #94a3b8; font-size: 0.9rem;">Tiempo R.</th>
                                <th style="text-align: center; padding: 12px; color: #94a3b8; font-size: 0.9rem;">Resultado</th>
                            </tr>
                        </thead>
                        <tbody id="resueltosTableBody">
                            <!-- Se poblará dinámicamente -->
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        // Renderizar dinámicamente para evitar problemas de alcance
        setTimeout(() => {
            const allTickets = getAllTickets();
            const resueltos = allTickets.filter(t => {
                const estado = normalizeText(t.estado);
                return estado === 'resuelto' || estado === 'cerrado';
            });
            
            document.getElementById('countResueltosLabel').textContent = `Mostrando tickets resueltos desde 2026-01-01 a hoy (${resueltos.length} tickets total)`;
            
            document.getElementById('resueltosTableBody').innerHTML = resueltos.map(t => {
                const sla = calculateTicketSLA(t);
                const codigoVisual = t.name || t.codigo || t.number || t.id || '---';
                
                let estadoColor = '#94a3b8';
                if (t.estado === 'Revisando') estadoColor = '#f59e0b';
                else if (t.estado === 'Resuelto' || t.estado === 'Cerrado') estadoColor = '#22c55e';
                else if (t.estado === 'Pendiente de Confirmacion') estadoColor = '#8b5cf6';
                else if (t.estado === 'Pendiente de Informacion') estadoColor = '#ef4444';
                
                let badgeStyle = "background: rgba(148, 163, 184, 0.1); color: #94a3b8;";
                if (sla.resultado === 'Resuelto') badgeStyle = "background: rgba(34, 197, 94, 0.1); color: #4ade80;";
                if (sla.resultado === 'En curso') badgeStyle = "background: rgba(59, 130, 246, 0.1); color: #60a5fa;";
                if (sla.resultado === 'Escalado') badgeStyle = "background: rgba(249, 115, 22, 0.1); color: #fb923c;";
                if (sla.resultado === 'Pausado') badgeStyle = "background: rgba(234, 179, 8, 0.1); color: #facc15;";
                
                return `
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <td style="padding: 12px; font-family: monospace; color: #3b82f6; font-size: 12px; font-weight: bold;">${escapeHtml(codigoVisual)}</td>
                        <td style="padding: 12px; color: #f1f5f9; font-size: 13px;">${escapeHtml(t.asunto || t.subject || 'Sin asunto')}</td>
                        <td style="padding: 12px;">
                            <span style="color: ${estadoColor}; font-weight: 500;">${escapeHtml(t.estado || '---')}</span>
                        </td>
                        <td style="padding: 12px; font-weight: bold; color: #60a5fa; text-align: center; font-family: monospace; font-size: 12px;">
                            ${sla.tiempoFormateado || sla.tiempoTranscurridoHrs}
                        </td>
                        <td style="padding: 12px; text-align: center;">
                            <span style="padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; ${badgeStyle}">${escapeHtml(sla.resultado)}</span>
                        </td>
                    </tr>
                `;
            }).join('');
        }, 100);
        return;
        return;
    }

    const metrics = calculateSupportMetrics(person);
    
    // Variable para el filtro actual (fuera de la función para que persista)
    if (!window.filtroEstadoActual) {
        window.filtroEstadoActual = 'todos';
    }
    
    // 1. Inyectamos estilos específicos para este modal
    const modalContainer = document.getElementById('supportStaffModal');
    if (modalContainer) {
        const innerContent = modalContainer.querySelector('.glass') || modalContainer.querySelector('div:not(.modal-backdrop)');
        if (innerContent) {
            innerContent.style.width = '90%';
            innerContent.style.maxWidth = '1350px';
            innerContent.style.maxHeight = '90vh';
            innerContent.style.overflowY = 'auto';
            innerContent.classList.add('custom-scrollbar');
        }
    }

    // Función para renderizar la tabla con filtro (definida ANTES de usarla)
    function renderTablaConFiltro(filtroEstado) {
        let ticketsFiltrados = metrics.tickets;
        
        if (filtroEstado !== 'todos') {
            ticketsFiltrados = metrics.tickets.filter(t => t.estado === filtroEstado);
        }
        
        const tbody = document.getElementById('staffTicketsBody');
        if (!tbody) return;
        
        if (ticketsFiltrados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 40px; color: #64748b;">
                <i class="fa-solid fa-filter" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                No hay tickets con el estado "${filtroEstado === 'todos' ? 'seleccionado' : filtroEstado}"
            </tr></tr>`;
            return;
        }
        
        tbody.innerHTML = ticketsFiltrados.map(t => {
            const sla = calculateTicketSLA(t);
            const codigoVisual = t.name || t.codigo || t.number || t.id || '---';
            
            let badgeStyle = "background: rgba(148, 163, 184, 0.1); color: #94a3b8;";
            if (sla.resultado === 'Resuelto') badgeStyle = "background: rgba(34, 197, 94, 0.1); color: #4ade80;";
            if (sla.resultado === 'En curso') badgeStyle = "background: rgba(59, 130, 246, 0.1); color: #60a5fa;";
            if (sla.resultado === 'Escalado') badgeStyle = "background: rgba(249, 115, 22, 0.1); color: #fb923c;";
            if (sla.resultado === 'Pausado') badgeStyle = "background: rgba(234, 179, 8, 0.1); color: #facc15;";
            
            let estadoColor = '#94a3b8';
            if (t.estado === 'Revisando') estadoColor = '#f59e0b';
            else if (t.estado === 'Resuelto' || t.estado === 'Cerrado') estadoColor = '#22c55e';
            else if (t.estado === 'Pendiente de Confirmacion') estadoColor = '#8b5cf6';
            else if (t.estado === 'Pendiente de Informacion') estadoColor = '#ef4444';
            
            return `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <td style="padding: 12px; font-family: monospace; color: #3b82f6; font-size: 12px; font-weight: bold;">${escapeHtml(codigoVisual)}</td>
                    <td style="padding: 12px; color: #f1f5f9; font-size: 13px;">${escapeHtml(t.subject || t.asunto || 'Sin asunto')}</td>
                    <td style="padding: 12px;">
                        <span style="color: ${estadoColor}; font-weight: 500;">${escapeHtml(t.estado || '---')}</span>
                    </td>
                    <td style="padding: 12px; font-weight: bold; color: #60a5fa; text-align: center; font-family: monospace; font-size: 12px;">
                        ${sla.tiempoFormateado || sla.tiempoTranscurridoHrs}
                    </td>
                    <td style="padding: 12px; text-align: right;">
                        <span style="padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; ${badgeStyle}">${escapeHtml(sla.resultado)}</span>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Contar tickets por estado
    const contarPorEstado = (estado) => {
        return metrics.tickets.filter(t => t.estado === estado).length;
    };
    
    const totalTickets = metrics.tickets.length;
    const revisandoCount = contarPorEstado('Revisando');
    const pendienteConfirmacionCount = contarPorEstado('Pendiente de Confirmacion');
    const pendienteInformacionCount = contarPorEstado('Pendiente de Informacion');
    const resueltoCount = contarPorEstado('Resuelto');
    const cerradoCount = contarPorEstado('Cerrado');
    const abiertoCount = contarPorEstado('Abierto');

    detail.innerHTML = `
        <div style="padding: 10px; margin-top: 10px;">
            <!-- Header con botón de filtro -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-wrap: wrap; gap: 10px;">
                <h3 style="color: #f1f5f9; font-size: 16px; margin: 0;">
                    ${person.nombre} - <span style="color: #94a3b8; font-weight: normal;">Resumen de Desempeño (${totalTickets} tickets)</span>
                
                <!-- Dropdown de filtro por estado -->
                <div class="filter-dropdown" style="position: relative;">
                    <button id="filterEstadoBtn" class="glass" style="padding: 8px 16px; display: flex; align-items: center; gap: 8px; cursor: pointer; background: rgba(59, 130, 246, 0.15); border: 1px solid rgba(59, 130, 246, 0.3); border-radius: 8px;">
                        <i class="fa-solid fa-filter"></i>
                        ${window.filtroEstadoActual === 'todos' ? 'Todos los estados' : window.filtroEstadoActual}
                        <i class="fa-solid fa-chevron-down" style="font-size: 0.7rem;"></i>
                    </button>
                    <div id="filterEstadoMenu" style="display: none; position: absolute; top: 100%; right: 0; margin-top: 5px; background: #1e293b; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; min-width: 200px; z-index: 100; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.3);">
                        <div class="filter-option" data-estado="todos" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-list"></i> Todos (${totalTickets})
                        </div>
                        <div class="filter-option" data-estado="Revisando" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-rotate-right" style="color: #f59e0b;"></i> Revisando (${revisandoCount})
                        </div>
                        <div class="filter-option" data-estado="Pendiente de Confirmacion" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-clock" style="color: #8b5cf6;"></i> Pendiente Confirmación (${pendienteConfirmacionCount})
                        </div>
                        <div class="filter-option" data-estado="Pendiente de Informacion" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-hourglass-half" style="color: #ef4444;"></i> Pendiente Información (${pendienteInformacionCount})
                        </div>
                        <div class="filter-option" data-estado="Abierto" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-envelope-open" style="color: #3b82f6;"></i> Abierto (${abiertoCount})
                        </div>
                        <div class="filter-option" data-estado="Resuelto" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <i class="fa-solid fa-check-circle" style="color: #22c55e;"></i> Resuelto (${resueltoCount})
                        </div>
                        <div class="filter-option" data-estado="Cerrado" style="padding: 10px 16px; cursor: pointer; transition: all 0.2s;">
                            <i class="fa-solid fa-check-double" style="color: #22c55e;"></i> Cerrado (${cerradoCount})
                        </div>
                    </div>
                </div>
            </div>

            <!-- KPIs -->
            <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin-bottom: 24px;">
                <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.05); text-align: center;">
                    <div style="color: #94a3b8; font-size: 10px; text-transform: uppercase;">Total</div>
                    <div style="color: #f1f5f9; font-size: 18px; font-weight: bold;">${totalTickets || 0}</div>
                </div>
                <div style="background: rgba(34, 197, 94, 0.05); padding: 12px; border-radius: 10px; border: 1px solid rgba(34, 197, 94, 0.1); text-align: center;">
                    <div style="color: #4ade80; font-size: 10px; text-transform: uppercase;">Resueltas</div>
                    <div style="color: #4ade80; font-size: 18px; font-weight: bold;">${metrics.resolved || 0}</div>
                </div>
                <div style="background: rgba(59, 130, 246, 0.05); padding: 12px; border-radius: 10px; border: 1px solid rgba(59, 130, 246, 0.1); text-align: center;">
                    <div style="color: #60a5fa; font-size: 10px; text-transform: uppercase;">Pendientes</div>
                    <div style="color: #60a5fa; font-size: 18px; font-weight: bold;">${metrics.pending || 0}</div>
                </div>
            </div>

            <!-- Tabla con ID para actualizar dinámicamente -->
            <div style="border-radius: 12px; background: #0f172a; border: 1px solid rgba(255,255,255,0.08); overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; min-width: 700px;">
                    <thead style="position: sticky; top: 0; background: #1e293b; z-index: 10;">
                        <tr>
                            <th style="text-align:left; padding:12px; color:#94a3b8; font-size: 11px; text-transform: uppercase;">ID</th>
                            <th style="text-align:left; padding:12px; color:#94a3b8; font-size: 11px; text-transform: uppercase;">Asunto</th>
                            <th style="text-align:left; padding:12px; color:#94a3b8; font-size: 11px; text-transform: uppercase;">Estado</th>
                            <th style="text-align:center; padding:12px; color:#94a3b8; font-size: 11px; text-transform: uppercase;">Tiempo R.</th>
                            <th style="text-align:right; padding:12px; color:#94a3b8; font-size: 11px; text-transform: uppercase;">Resultado</th>
                        </tr>
                    </thead>
                    <tbody id="staffTicketsBody">
                        ${renderTablaConFiltro(window.filtroEstadoActual)}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // Agregar funcionalidad al dropdown
    const filterBtn = document.getElementById('filterEstadoBtn');
    const filterMenu = document.getElementById('filterEstadoMenu');
    
    if (filterBtn && filterMenu) {
        // Abrir/cerrar menú
        filterBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isVisible = filterMenu.style.display === 'block';
            filterMenu.style.display = isVisible ? 'none' : 'block';
        });
        
        // Cerrar menú al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (!filterBtn.contains(e.target) && !filterMenu.contains(e.target)) {
                filterMenu.style.display = 'none';
            }
        });
        
        // Manejar clic en opciones
        document.querySelectorAll('.filter-option').forEach(option => {
            option.addEventListener('click', () => {
                const estado = option.dataset.estado;
                window.filtroEstadoActual = estado;
                
                // Actualizar tabla
                renderTablaConFiltro(estado);
                
                // Actualizar texto del botón
                const selectedText = option.textContent.trim();
                filterBtn.innerHTML = `<i class="fa-solid fa-filter"></i> ${selectedText} <i class="fa-solid fa-chevron-down" style="font-size: 0.7rem;"></i>`;
                
                // Cerrar menú
                filterMenu.style.display = 'none';
                
                // Remover estilo activo de todas las opciones
                document.querySelectorAll('.filter-option').forEach(opt => {
                    opt.style.background = '';
                });
                option.style.background = 'rgba(59, 130, 246, 0.2)';
            });
        });
    }

    // 2. Lógica para cerrar al hacer clic fuera del modal
    modalContainer.addEventListener('click', (e) => {
        if (e.target.id === 'supportStaffModal') {
            closeSupportStaffModal();
        }
    });
    
    // 🔥 NUEVO: Renderizar la tabla por defecto con TODOS los tickets
    // Esto asegura que al abrir se vean todos los tickets sin tener que hacer clic en filtrar
    setTimeout(() => {
        renderTablaConFiltro('todos');
    }, 100);
}

function calculateSupportAnalytics() {
    const stats = supportStaff.map(person => {
        const metrics = calculateSupportMetrics(person);
        return {
            nombre: person.nombre,
            ...metrics
        };
    });

    // Añadir "Otros"
    const otrosMetrics = calculateSupportMetrics(otrosPerson);
    stats.push({
        nombre: otrosPerson.nombre,
        ...otrosMetrics
    });

    return stats;
}
function closeSupportStaffModal() {
    document.getElementById('supportStaffModal')?.classList.remove('active');
}

function renderSupportAnalytics() {
    const container = document.getElementById('supportAnalyticsContent');
    if (!container) return;

    const stats = calculateSupportAnalytics();
    const globalMetrics = calculateSupportMetrics(null); // Obtener métricas globales únicas

    const byResolved = [...stats].sort((a, b) => b.resolved - a.resolved);
    const byPending = [...stats].sort((a, b) => b.pending - a.pending);
    const byFastest = [...stats].sort((a, b) => a.avgResolveDays - b.avgResolveDays);
    const byLoad = [...stats].sort((a, b) => b.total - a.total);

    container.innerHTML = `
        <div class="kpi-grid" style="margin-bottom: 20px;">
            <div class="kpi-card glass">
                <div class="kpi-info">
                    <h3>Personal</h3>
                    <div class="kpi-value">${supportStaff.length} + Otros</div>
                </div>
            </div>

            <div class="kpi-card glass">
                <div class="kpi-info">
                    <h3>Total incidencias</h3>
                    <div class="kpi-value">${globalMetrics.total}</div>
                </div>
            </div>

            <div class="kpi-card glass">
                <div class="kpi-info">
                    <h3>Total resueltas</h3>
                    <div class="kpi-value">${globalMetrics.resolved}</div>
                </div>
            </div>

            <div class="kpi-card glass">
                <div class="kpi-info">
                    <h3>Total pendientes</h3>
                    <div class="kpi-value">${globalMetrics.pending}</div>
                </div>
            </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div class="glass" style="padding: 16px;">
                <h3>Quién resolvió más</h3>
                ${byResolved.map(p => `<p>${p.nombre}: <b>${p.resolved}</b></p>`).join('')}
            </div>

            <div class="glass" style="padding: 16px;">
                <h3>Quién tiene más pendientes</h3>
                ${byPending.map(p => `<p>${p.nombre}: <b>${p.pending}</b></p>`).join('')}
            </div>

            <div class="glass" style="padding: 16px;">
                <h3>Quién cerró más rápido</h3>
                ${byFastest.map(p => `<p>${p.nombre}: <b>${Number.isFinite(p.avgResolveDays) ? p.avgResolveDays.toFixed(1) : '0.0'}</b> días</p>`).join('')}
            </div>

            <div class="glass" style="padding: 16px;">
                <h3>Quién tiene más carga actual</h3>
                ${byLoad.map(p => `<p>${p.nombre}: <b>${p.total}</b></p>`).join('')}
            </div>

            <div class="glass" style="padding: 16px;">
                <h3>Tickets críticos por persona</h3>
                ${stats.map(p => `<p>${p.nombre}: <b>${p.critical}</b></p>`).join('')}
            </div>

            <div class="glass" style="padding: 16px;">
                <h3>Tickets atrasados por persona</h3>
                ${stats.map(p => `<p>${p.nombre}: <b>${p.overdue}</b></p>`).join('')}
            </div>
        </div>
    `;
}

function openSupportStaffModal() {
    document.getElementById('supportStaffModal')?.classList.add('active');

    const fromInput = document.getElementById('supportDateFrom');
    const toInput = document.getElementById('supportDateTo');

    // Fecha Desde: 2026-01-01 (inicio del sistema)
    // Fecha Hasta: fecha actual (dinámica)
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    const fechaActual = `${año}-${mes}-${dia}`;

    // 🔥 Solo setear si no tienen valor
    if (fromInput && !fromInput.value) {
        fromInput.value = '2026-01-01';
        console.log('📅 Fecha Desde setteada:', fromInput.value);
    }
    if (toInput && !toInput.value) {
        toInput.value = fechaActual;
        console.log('📅 Fecha Hasta setteada:', toInput.value);
    }

    selectedSupportPerson = null;
    renderSupportStaffCards();
    renderSupportPersonDetail(selectedSupportPerson);
}

function openSupportAnalyticsModal() {
    document.getElementById('supportAnalyticsModal')?.classList.add('active');
}

function closeSupportAnalyticsModal() {
    document.getElementById('supportAnalyticsModal')?.classList.remove('active');
}

// ============================================
// EXPORTAR EXCEL COMPLETO - Personal de Soporte
// ============================================

async function exportarExcelCompletoPersonal() {
    if (!window.globalTickets || !Array.isArray(window.globalTickets)) {
        alert("No hay datos para exportar");
        return;
    }

    const btnExport = document.getElementById('btnExportSupportExcel');
    const textoOriginal = btnExport?.innerHTML;
    if (btnExport) {
        btnExport.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generando Excel...';
        btnExport.disabled = true;
    }

    try {
        if (typeof XLSX === 'undefined') {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        const wb = XLSX.utils.book_new();
        const totalGeneral = { total: 0, resueltos: 0, pendientes: 0 };

        for (const person of supportStaff) {
            const metrics = calculateSupportMetrics(person);
            const tickets = metrics.tickets;

            if (tickets.length === 0) continue;

            totalGeneral.total += tickets.length;
            totalGeneral.resueltos += tickets.filter(t => isResolvedState(t.estado)).length;
            totalGeneral.pendientes += tickets.filter(t => isActiveState(t.estado)).length;

            const rows = tickets.map(t => {
                const sla = calculateTicketSLA(t);
                const asignados = getTicketAssignedEmails(t);
                return {
                    "ID": t.name || t.codigo || '---',
                    "Asunto": t.asunto || t.subject || 'Sin asunto',
                    "Estado": t.estado || '---',
                    "Asignado a": asignados.length ? asignados.join(', ') : '---',
                    "Tipo Problema": t.tipo_de_problema || 'ERP',
                    "Fecha Creación": t.creation ? t.creation.split(' ')[0] : '---',
                    "Código Tarea": t.codigo_tarea || '---',
                    "Estado Tarea": t.estado_tarea || '---',
                    "SLA - Tiempo": sla.tiempoFormateado || sla.tiempoTranscurridoHrs || '---',
                    "SLA - Resultado": sla.resultado || '---'
                };
            });

            const ws = XLSX.utils.json_to_sheet(rows);
            ws['!cols'] = [
                { wch: 15 }, { wch: 45 }, { wch: 18 }, { wch: 30 },
                { wch: 15 }, { wch: 16 }, { wch: 15 }, { wch: 22 }, { wch: 14 }, { wch: 14 }
            ];
            XLSX.utils.book_append_sheet(wb, ws, person.nombre.substring(0, 31));
        }

        // Hoja: Otros
        const otrosMetrics = calculateSupportMetrics(otrosPerson);
        if (otrosMetrics.tickets.length > 0) {
            totalGeneral.total += otrosMetrics.tickets.length;
            totalGeneral.resueltos += otrosMetrics.tickets.filter(t => isResolvedState(t.estado)).length;
            totalGeneral.pendientes += otrosMetrics.tickets.filter(t => isActiveState(t.estado)).length;

            const otrosRows = otrosMetrics.tickets.map(t => {
                const sla = calculateTicketSLA(t);
                const asignados = getTicketAssignedEmails(t);
                return {
                    "ID": t.name || t.codigo || '---',
                    "Asunto": t.asunto || t.subject || 'Sin asunto',
                    "Estado": t.estado || '---',
                    "Asignado a": asignados.length ? asignados.join(', ') : '---',
                    "Tipo Problema": t.tipo_de_problema || 'ERP',
                    "Fecha Creación": t.creation ? t.creation.split(' ')[0] : '---',
                    "Código Tarea": t.codigo_tarea || '---',
                    "Estado Tarea": t.estado_tarea || '---',
                    "SLA - Tiempo": sla.tiempoFormateado || sla.tiempoTranscurridoHrs || '---',
                    "SLA - Resultado": sla.resultado || '---'
                };
            });

            const wsOtros = XLSX.utils.json_to_sheet(otrosRows);
            wsOtros['!cols'] = [
                { wch: 15 }, { wch: 45 }, { wch: 18 }, { wch: 30 },
                { wch: 15 }, { wch: 16 }, { wch: 15 }, { wch: 22 }, { wch: 14 }, { wch: 14 }
            ];
            XLSX.utils.book_append_sheet(wb, wsOtros, "Otros");
        }

        // Hoja de resumen
        const resumenPeople = [...supportStaff];
        if (otrosMetrics.tickets.length > 0) {
            resumenPeople.push(otrosPerson);
        }
        const resumenRows = resumenPeople.map(person => {
            const metrics = person.owner === '__otros__' ? otrosMetrics : calculateSupportMetrics(person);
            return {
                "Personal": person.nombre,
                "Total Tickets": metrics.total,
                "Resueltos": metrics.resolved,
                "Pendientes": metrics.pending,
                "Críticos": metrics.critical,
                "Atrasados": metrics.overdue,
                "Prom. Días Resolución": Number.isFinite(metrics.avgResolveDays) ? +metrics.avgResolveDays.toFixed(1) : 0
            };
        });

        const wsSummary = XLSX.utils.json_to_sheet(resumenRows);
        wsSummary['!cols'] = [
            { wch: 25 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 20 }
        ];
        XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen General");

        const ahora = new Date();
        const timestamp = `${ahora.getFullYear()}-${String(ahora.getMonth()+1).padStart(2,'0')}-${String(ahora.getDate()).padStart(2,'0')}`;
        const nombreArchivo = `Estadistica_Personal_Soporte_${timestamp}.xlsx`;

        XLSX.writeFile(wb, nombreArchivo);

        alert(`✅ Exportado correctamente\n\n👥 ${supportStaff.length} personales\n📊 ${totalGeneral.total} tickets totales\n📁 ${nombreArchivo}`);

    } catch (error) {
        console.error("Error al exportar Excel:", error);
        alert("Error al generar Excel: " + error.message);
    } finally {
        if (btnExport) {
            btnExport.innerHTML = textoOriginal || '<i class="fa-solid fa-file-excel"></i> Excel completo';
            btnExport.disabled = false;
        }
    }
}

document.getElementById('btnStatsPersonal')?.addEventListener('click', openSupportStaffModal);
document.getElementById('btnExportSupportExcel')?.addEventListener('click', exportarExcelCompletoPersonal);
document.getElementById('btnAnalyticsSupport')?.addEventListener('click', openSupportAnalyticsModal);
document.getElementById('closeSupportStaffModal')?.addEventListener('click', closeSupportStaffModal);
document.getElementById('closeSupportAnalyticsModal')?.addEventListener('click', closeSupportAnalyticsModal);

document.getElementById('btnApplySupportDates')?.addEventListener('click', () => {
    renderSupportStaffCards();
    renderSupportPersonDetail(selectedSupportPerson);
});



//pasamos con el boton soporte en vivo
//pasamos con el boton soporte en vivo

//pasamos con el boton soporte en vivo

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function openSupportAnalyticsModal() {
    const modal = document.getElementById('supportAnalyticsModal');
    if (!modal) return;
    modal.style.display = 'flex';
}

function closeSupportAnalyticsModal() {
    const modal = document.getElementById('supportAnalyticsModal');
    if (!modal) return;
    modal.style.display = 'none';
}

function getLiveSupportTickets() {
    if (!Array.isArray(globalTickets)) return [];

    return globalTickets.filter(ticket => {
        const estado = String(ticket.estado || '').trim().toLowerCase();
        return estado === 'revisando';
    });
}

function getAreaByTaskStatus(estadoTarea) {
    const estado = String(estadoTarea || '').trim();

    const areaMap = {
        'Abrir/Abierto': 'Gestión',
        'Rechazado por Mal Detalle': 'Gestión',
        'Pendiente de Pruebas por Solicitante': 'Gestión',

        'Trabajando': 'Programación',
        'Observado': 'Programación',
        'Pendiente de Pull': 'Programación',
        'Aprobado para Subir': 'Programación',

        'Pendiente de revisar': 'QA',
        'En QA': 'QA',
        'Subido a copia': 'QA',
        'Cambios Subidos': 'QA',

        'Completado': 'Soporte'
    };

    return areaMap[estado] || '-';
}

function minutesBetween(dateA, dateB) {
    if (!dateA || !dateB) return 0;
    return Math.max(0, Math.round((dateB - dateA) / 60000));
}

function formatHours(minutes) {
    return +(minutes / 60).toFixed(2);
}

function normalizeState(value = '') {
    return String(value).trim().toLowerCase();
}

function parseSupportDate(raw) {
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

function getTicketDate(ticket, fields = []) {
    for (const field of fields) {
        if (ticket[field]) {
            const d = parseSupportDate(ticket[field]);
            if (d) return d;
        }
    }
    return null;
}

function calculateTicketSLA(ticket) {
    const now = new Date();

    const created = getTicketDate(ticket, [
        'creation',
        'created_at',
        'fecha_creacion',
        'creado_en'
    ]);

    const closed = getTicketDate(ticket, [
        'fecha_cierre',
        'closed_at',
        'resolved_at',
        'fecha_resolucion',
        'fecha_solucion'
    ]);

    const estado = normalizeState(ticket.estado || '');
    const estadoTarea = normalizeState(ticket.estado_tarea || ticket.task_status || '');

    if (!created) {
        return {
            tiempoTranscurridoMin: 0,
            tiempoTranscurridoHrs: 0,
            resultado: 'Sin fecha creación'
        };
    }

    const fin = closed || now;
    const tiempoTranscurridoMin = minutesBetween(created, fin);

    const pausado =
        estado === 'pendiente de información' ||
        estado === 'pendiente de informacion' ||
        estado === 'pendiente de confirmación' ||
        estado === 'pendiente de confirmacion';

    const rechazado = estado === 'rechazado por mal detalle';

    const escalado =
        estadoTarea === 'trabajando' ||
        estadoTarea === 'pendiente de revisar' ||
        estadoTarea === 'en qa' ||
        estadoTarea === 'pendiente de pull' ||
        estadoTarea === 'aprobado para subir' ||
        estadoTarea === 'cambios subidos' ||
        estadoTarea === 'subido a copia' ||
        estadoTarea === 'observado';

    let resultado = 'En curso';

    if (rechazado) {
        resultado = 'No aplica';
    } else if (pausado) {
        resultado = 'Pausado';
    } else if (escalado) {
        resultado = 'Escalado';
    } else if (estado === 'resuelto' || estado === 'cerrado') {
        resultado = 'Resuelto';
    }

    return {
        tiempoTranscurridoMin,
        tiempoTranscurridoHrs: formatHours(tiempoTranscurridoMin),
        tiempoFormateado: formatTiempoLegible(tiempoTranscurridoMin),
        resultado
    };
}

function renderSupportAnalyticsModal(tickets = []) {
    const container = document.getElementById('supportAnalyticsContent');
    if (!container) return;

    // 1. Mapeo de estados de tarea a áreas (solo cuando HAY código de tarea)
    function getAreaByTaskStatus(estadoTarea) {
        const estado = String(estadoTarea || '').trim();

        // Gestión (tareas administrativas/gestión)
        const gestionStates = new Set([
            'Abrir/Abierto', 'Rechazado por Mal Detalle', 
            'Pendiente de Pruebas por Solicitante', 'Cancelado'
        ]);
        
        // Programación (desarrollo)
        const programacionStates = new Set([
            'Trabajando', 'Observado', 'Aprobado para Subir', 
            'Pendiente de Pull', 'Atrasado'
        ]);
        
        // QA (control de calidad)
        const qaStates = new Set([
            'Pendiente de revisar', 'En QA', 'Subido a copia', 'Cambios Subidos', 'Completado'
        ]);

        if (gestionStates.has(estado)) return 'Gestión';
        if (programacionStates.has(estado)) return 'Programación';
        if (qaStates.has(estado)) return 'QA';
        
        return null;
    }
    
    // 2. Función para determinar el área final del ticket (CRITERIO PRINCIPAL: codigo_tarea)
    function determinarArea(ticket) {
        // CRITERIO CLAVE: Verificar si tiene código de tarea (Tarea ERP Over)
        const codigoTarea = (ticket.codigo_tarea || '').toString().trim();
        const tieneCodigoTarea = codigoTarea !== '';
        
        // REGLA 1: Si NO tiene código de tarea → SOPORTE (sin importar estado_tarea)
        if (!tieneCodigoTarea) {
            return 'Soporte';
        }
        
        // REGLA 2: Si TIENE código de tarea, ir al área según estado_tarea
        const estadoTarea = (ticket.estado_tarea || ticket.task_status || '').toString().trim();
        const area = getAreaByTaskStatus(estadoTarea);
        
        if (area) return area;
        
        // REGLA 3: Por defecto, si tiene código pero estado_tarea no está en los sets
        return 'Gestión'; // Por defecto va a Gestión si tiene tarea pero estado no reconocido
    }
    
    // 3. Procesar todos los tickets activos (excluir Resuelto/Cerrado)
    const allProcessedTickets = (Array.isArray(tickets) ? tickets : [])
        .filter(t => {
            const estado = (t.estado || '').toString().toLowerCase().trim();
            // Excluir Resuelto y Cerrado del flujo activo
            return estado !== 'resuelto' && estado !== 'cerrado';
        })
        .map(t => ({
            ...t,
            calculatedArea: determinarArea(t),
            tieneCodigoTarea: (t.codigo_tarea || '').toString().trim() !== ''
        }));

    // Estadísticas para debugging
    console.log(`📊 Soporte en vivo - Total tickets activos: ${allProcessedTickets.length}`);
    console.log(`   🔵 Soporte (sin código tarea): ${allProcessedTickets.filter(t => t.calculatedArea === 'Soporte').length}`);
    console.log(`   📋 Gestión: ${allProcessedTickets.filter(t => t.calculatedArea === 'Gestión').length}`);
    console.log(`   💻 Programación: ${allProcessedTickets.filter(t => t.calculatedArea === 'Programación').length}`);
    console.log(`   🔍 QA: ${allProcessedTickets.filter(t => t.calculatedArea === 'QA').length}`);

    // Función para renderizar filas de la tabla
    const renderTableRows = (filteredList) => {
        if (filteredList.length === 0) {
            return `<tr><td colspan="6" style="padding: 40px; text-align: center; color: #64748b;">
                <i class="fa-solid fa-inbox" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                No hay incidencias en el área seleccionada.
            </td></tr>`;
        }
        return filteredList.map(ticket => {
            const nombre = ticket.asunto || ticket.subject || 'Sin nombre';
            const codigo = ticket.name || ticket.codigo || ticket.number || '---';
            const estadoTarea = ticket.estado_tarea || ticket.task_status || '';
            const codigoTarea = (ticket.codigo_tarea || '').toString().trim();
            const sla = calculateTicketSLA(ticket);
            const area = ticket.calculatedArea;
            
            // Color del badge del área
            let areaColor = '#94a3b8';
            let areaBg = 'rgba(148, 163, 184, 0.1)';
            let areaIcon = '❓';
            if (area === 'Soporte') { areaColor = '#3b82f6'; areaBg = 'rgba(59, 130, 246, 0.15)'; areaIcon = '🟢'; }
            if (area === 'Gestión') { areaColor = '#10b981'; areaBg = 'rgba(16, 185, 129, 0.15)'; areaIcon = '📋'; }
            if (area === 'Programación') { areaColor = '#f59e0b'; areaBg = 'rgba(245, 158, 11, 0.15)'; areaIcon = '💻'; }
            if (area === 'QA') { areaColor = '#8b5cf6'; areaBg = 'rgba(139, 92, 246, 0.15)'; areaIcon = '🔍'; }

            let badgeStyle = "background: rgba(148, 163, 184, 0.1); color: #94a3b8;"; 
            if (sla.resultado === 'En curso') badgeStyle = "background: rgba(34, 197, 94, 0.1); color: #4ade80;";
            if (sla.resultado === 'Escalado') badgeStyle = "background: rgba(249, 115, 22, 0.1); color: #fb923c;";
            if (sla.resultado === 'Pausado') badgeStyle = "background: rgba(234, 179, 8, 0.1); color: #facc15;";

            // Mostrar estado de tarea o mensaje de "Sin tarea"
            const estadoTareaDisplay = estadoTarea || '<span style="color: #ef4444;"><i class="fa-solid fa-ban"></i> Sin tarea asignada</span>';
            
            // Mostrar código de tarea si existe
            const codigoTareaDisplay = codigoTarea 
                ? `<span style="background: rgba(16, 185, 129, 0.15); color: #4ade80; padding: 2px 8px; border-radius: 12px; font-size: 0.65rem;"><i class="fa-solid fa-code-branch"></i> ${escapeHtml(codigoTarea)}</span>`
                : `<span style="background: rgba(239, 68, 68, 0.15); color: #f87171; padding: 2px 8px; border-radius: 12px; font-size: 0.65rem;"><i class="fa-solid fa-exclamation-triangle"></i> Sin código tarea</span>`;
            
            // Badge de atención prioritaria para Soporte
            const soporteBadge = area === 'Soporte' 
                ? '<span style="background: #ef4444; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.65rem; margin-left: 8px;"><i class="fa-solid fa-headset"></i> Pendiente asignación</span>' 
                : '';

            return `
                <tr class="row-hover" style="transition: all 0.2s ease; cursor: pointer;" onclick="verDetalle('${codigo}')">
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); font-weight: 500; color: #f1f5f9; font-size: 13px;">
                        <div>${escapeHtml(String(nombre))}</div>
                        <div style="margin-top: 6px; display: flex; gap: 8px; flex-wrap: wrap;">
                            ${codigoTareaDisplay}
                            ${soporteBadge}
                        </div>
                    </td>
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); font-family: monospace; color: #60a5fa; font-size: 12px;">${escapeHtml(String(codigo))}</td>
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #cbd5e1; font-size: 13px;">
                        <span style="display: flex; align-items: center; gap: 6px;">
                            <span style="width: 6px; height: 6px; background: ${area === 'Soporte' ? '#ef4444' : '#3b82f6'}; border-radius: 50%;"></span>
                            ${estadoTareaDisplay}
                        </span>
                    </td>
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <span style="background: ${areaBg}; color: ${areaColor}; padding: 4px 12px; border-radius: 20px; font-size: 0.7rem; font-weight: 600;">
                            ${areaIcon} ${area}
                        </span>
                    </td>
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); font-weight: 600; color: #3b82f6; text-align: center; font-size: 12px; font-family: monospace;">
                        ${sla.tiempoFormateado || sla.tiempoTranscurridoHrs}
                    </td>
                    <td style="padding: 14px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); text-align: right;">
                        <span style="padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; ${badgeStyle}">${escapeHtml(String(sla.resultado))}</span>
                    </td>
                </tr>`;
        }).join('');
    };

    // 4. Estructura principal
    container.innerHTML = `
        <style>
            #supportAnalyticsModal .glass, #supportAnalyticsModal > div:not(.modal-backdrop) { 
                width: 95% !important; max-width: 1400px !important; min-width: 90% !important; margin: 20px auto !important;
            }
            .filter-select {
                background: #1e293b; color: #f1f5f9; border: 1px solid rgba(255,255,255,0.1);
                padding: 6px 12px; border-radius: 6px; font-size: 13px; outline: none; cursor: pointer;
            }
            .filter-select:focus { border-color: #3b82f6; }
            .row-hover:hover { background: rgba(255,255,255,0.03); }
        </style>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding: 0 5px; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <span style="background: rgba(59, 130, 246, 0.15); color: #3b82f6; padding: 4px 12px; border-radius: 20px; font-size: 12px;">
                    🟢 Soporte (sin tarea): ${allProcessedTickets.filter(t => t.calculatedArea === 'Soporte').length}
                </span>
                <span style="background: rgba(16, 185, 129, 0.15); color: #10b981; padding: 4px 12px; border-radius: 20px; font-size: 12px;">
                    📋 Gestión: ${allProcessedTickets.filter(t => t.calculatedArea === 'Gestión').length}
                </span>
                <span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; padding: 4px 12px; border-radius: 20px; font-size: 12px;">
                    💻 Programación: ${allProcessedTickets.filter(t => t.calculatedArea === 'Programación').length}
                </span>
                <span style="background: rgba(139, 92, 246, 0.15); color: #8b5cf6; padding: 4px 12px; border-radius: 20px; font-size: 12px;">
                    🔍 QA: ${allProcessedTickets.filter(t => t.calculatedArea === 'QA').length}
                </span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
                <label style="color: #94a3b8; font-size: 12px; font-weight: 600; text-transform: uppercase;">Filtrar por Área:</label>
                <select id="areaFilterSelect" class="filter-select">
                    <option value="Todas">📊 Todas las áreas</option>
                    <option value="Soporte">🟢 Soporte (sin tarea)</option>
                    <option value="Gestión">📋 Gestión</option>
                    <option value="Programación">💻 Programación</option>
                    <option value="QA">🔍 QA</option>
                </select>
            </div>
        </div>
        
        <div class="custom-scrollbar" style="max-height: 75vh; overflow-y: auto; border-radius: 12px; background: #0f172a; border: 1px solid rgba(255,255,255,0.08); width: 100%;">
            <table style="width: 100%; border-collapse: separate; border-spacing: 0; color: #e5e7eb;">
                <thead style="position: sticky; top: 0; z-index: 20;">
                    <tr style="background: #1e293b;">
                        <th style="text-align:left; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">Incidencia</th>
                        <th style="text-align:left; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">Código</th>
                        <th style="text-align:left; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">Estado Tarea</th>
                        <th style="text-align:left; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">Área</th>
                        <th style="text-align:center; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">Tiempo</th>
                        <th style="text-align:right; padding:16px 12px; color:#94a3b8; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #334155;">SLA</th>
                    </tr>
                </thead>
                <tbody id="supportTableBody">
                    ${renderTableRows(allProcessedTickets)}
                </tbody>
            </table>
        </div>
    `;

    // 5. Evento del filtro
    const areaFilter = document.getElementById('areaFilterSelect');
    const tableBody = document.getElementById('supportTableBody');

    areaFilter.addEventListener('change', (e) => {
        const selectedArea = e.target.value;
        let filtered = allProcessedTickets;
        
        if (selectedArea !== 'Todas') {
            filtered = allProcessedTickets.filter(t => t.calculatedArea === selectedArea);
        }
        
        tableBody.innerHTML = renderTableRows(filtered);
    });
}

document.getElementById('btnAnalyticsSupport')?.addEventListener('click', () => {
    const tickets = getLiveSupportTickets();
    renderSupportAnalyticsModal(tickets);
    openSupportAnalyticsModal();
});

document.getElementById('closeSupportAnalyticsModal')?.addEventListener('click', closeSupportAnalyticsModal);

document.getElementById('supportAnalyticsModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'supportAnalyticsModal') {
        closeSupportAnalyticsModal();
    }
});

/***/

function minutesBetween(dateA, dateB) {
    if (!dateA || !dateB) return 0;
    return Math.max(0, Math.round((dateB - dateA) / 60000));
}

function formatHours(minutes) {
    return +(minutes / 60).toFixed(2);
}

function normalizeState(value = '') {
    return String(value).trim().toLowerCase();
}

function isPauseState(state) {
    const s = normalizeState(state);
    return s === 'pendiente de información' ||
           s === 'pendiente de informacion' ||
           s === 'pendiente de confirmación' ||
           s === 'pendiente de confirmacion';
}

function isFinalSupportState(state) {
    const s = normalizeState(state);
    return s === 'resuelto' ||
           s === 'cerrado' ||
           s === 'escalado a gestor' ||
           s === 'escalado';
}

function isRejectedState(state) {
    const s = normalizeState(state);
    return s === 'rechazado por mal detalle';
}

function parseHistoryDate(raw) {
    if (!raw) return null;
    const d = new Date(String(raw).replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
}

function minutesBetween(dateA, dateB) {
    if (!dateA || !dateB) return 0;
    return Math.max(0, Math.round((dateB - dateA) / 60000));
}

function formatHours(minutes) {
    return +(minutes / 60).toFixed(2);
}

function normalizeState(value = '') {
    return String(value).trim().toLowerCase();
}

function parseSupportDate(raw) {
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

function getTicketDate(ticket, fields = []) {
    for (const field of fields) {
        if (ticket[field]) {
            const d = parseSupportDate(ticket[field]);
            if (d) return d;
        }
    }
    return null;
}

function calculateTicketSLA(ticket) {
    const created = getTicketDate(ticket, [
        'creation',
        'created_at',
        'fecha_creacion',
        'creado_en'
    ]);

    // Obtener fecha de resolución/cierre
    const resolvedDate = getTicketDate(ticket, [
        'fecha_resuelto',
        'fecha_cierre',
        'closed_at',
        'resolved_at',
        'fecha_resolucion',
        'fecha_solucion'
    ]);

    const estado = normalizeState(ticket.estado || '');
    const estadoTarea = normalizeState(ticket.estado_tarea || ticket.task_status || '');

    if (!created) {
        return {
            tiempoTranscurridoMin: 0,
            tiempoTranscurridoHrs: 0,
            tiempoFormateado: '-',
            resultado: 'Sin fecha creación'
        };
    }

    // Determinar la fecha de fin (si está resuelto/cerrado usa esa fecha)
    const isResolved = (estado === 'resuelto' || estado === 'cerrado');
    const endDate = (isResolved && resolvedDate) ? resolvedDate : null;
    
    let tiempoTranscurridoMin = 0;
    let tiempoFormateado = 'En curso';
    
    if (endDate) {
        // Si está resuelto/cerrado, mostrar tiempo total desde creación
        tiempoTranscurridoMin = minutesBetween(created, endDate);
        tiempoFormateado = formatTiempoLegible(tiempoTranscurridoMin);
    } else {
        // Si no está resuelto, mostrar tiempo desde creación hasta ahora
        tiempoTranscurridoMin = minutesBetween(created, new Date());
        tiempoFormateado = formatTiempoLegible(tiempoTranscurridoMin);
    }

    const pausado = estado === 'pendiente de información' ||
                    estado === 'pendiente de informacion' ||
                    estado === 'pendiente de confirmación' ||
                    estado === 'pendiente de confirmacion';

    const rechazado = estado === 'rechazado por mal detalle';

    const escalado = estadoTarea === 'trabajando' ||
                     estadoTarea === 'pendiente de revisar' ||
                     estadoTarea === 'en qa' ||
                     estadoTarea === 'pendiente de pull' ||
                     estadoTarea === 'aprobado para subir' ||
                     estadoTarea === 'cambios subidos' ||
                     estadoTarea === 'subido a copia' ||
                     estadoTarea === 'observado';

    let resultado = 'En curso';

    if (rechazado) {
        resultado = 'No aplica';
    } else if (pausado) {
        resultado = 'Pausado';
    } else if (escalado) {
        resultado = 'Escalado';
    } else if (isResolved) {
        resultado = 'Resuelto';
    }

    return {
        tiempoTranscurridoMin,
        tiempoTranscurridoHrs: formatHours(tiempoTranscurridoMin),
        tiempoFormateado,  // 👈 NUEVO: tiempo en formato legible
        resultado
    };
}

// Función para formatear tiempo de forma legible
function formatTiempoLegible(minutos) {
    if (minutos <= 0) return '0 min';
    
    const dias = Math.floor(minutos / (24 * 60));
    const horas = Math.floor((minutos % (24 * 60)) / 60);
    const mins = Math.floor(minutos % 60);
    
    const partes = [];
    
    if (dias > 0) {
        partes.push(`${dias}${dias === 1 ? 'día' : 'días'}`);
    }
    if (horas > 0) {
        partes.push(`${horas}h`);
    }
    if (mins > 0 || (dias === 0 && horas === 0)) {
        partes.push(`${mins}min`);
    }
    
    // Para tiempos muy cortos (menos de 1 minuto), mostrar segundos
    if (dias === 0 && horas === 0 && mins === 0 && minutos > 0) {
        const segs = Math.round(minutos * 60);
        return `${segs}seg`;
    }
    
    return partes.join(' ');
}

// CLIC FUERA
window.addEventListener('click', function(event) {
    const modalVivo = document.getElementById('supportAnalyticsModal');
    if (event.target === modalVivo) {
        modalVivo.style.display = 'none';
    }
});

// TECLAS (Esc y Espacio)
document.addEventListener('keydown', function(event) {
    const modalVivo = document.getElementById('supportAnalyticsModal');
    if (modalVivo && modalVivo.style.display === 'block') {
        if (event.key === "Escape" || event.code === "Space") {
            if (event.code === "Space") event.preventDefault(); // Evita scroll
            modalVivo.style.display = 'none';
        }
    }
});

// CLIC FUERA
window.addEventListener('click', function(event) {
    const modalPersonal = document.getElementById('supportStaffDetailModal');
    if (event.target === modalPersonal) {
        modalPersonal.style.display = 'none';
    }
});

// TECLAS (Esc y Espacio)
document.addEventListener('keydown', function(event) {
    const modalPersonal = document.getElementById('supportStaffDetailModal');
    if (modalPersonal && modalPersonal.style.display === 'block') {
        if (event.key === "Escape" || event.code === "Space") {
            if (event.code === "Space") event.preventDefault(); // Evita scroll
            modalPersonal.style.display = 'none';
        }
    }
});
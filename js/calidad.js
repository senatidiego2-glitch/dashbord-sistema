// ============================================
// LÓGICA PARA REPORTE DE CALIDAD
// ============================================

window.calidadGroups = {
    bienRegistradas: [],
    rechazadas: [],
    reabiertas: []
};

function esRechazado(t) {
    const estado = (t.estado || '').toLowerCase();
    const tags = (t._user_tags || '').toLowerCase();
    const categoria = (t.categoria || '').toLowerCase();
    const etiqueta = (t.etiqueta || '').toLowerCase();
    const asunto = (t.asunto || '').toLowerCase();
    
    return estado.includes('rechazad') || 
           tags.includes('rechazad') || 
           tags.includes('rechazada') ||
           categoria.includes('rechazad') || 
           etiqueta.includes('rechazad') ||
           asunto.includes('rechazad');
}

function esReabierto(t) {
    const tags = (t._user_tags || '').toLowerCase();
    const estado = (t.estado || '').toLowerCase();
    const asunto = (t.asunto || '').toLowerCase();
    
    // Verificar campos numéricos o flags
    const flagReabierto = t.reabierto == 1 || t.reabierta == 1 || (t.veces_reabierto && t.veces_reabierto > 0);
    
    return flagReabierto || 
           tags.includes('reabiert') ||
           estado.includes('reabiert') ||
           asunto.includes('reabiert');
}

function calcularMetricasCalidad(tickets) {
    const fechaDesde = document.getElementById('calFechaDesde')?.value || '2026-05-01';
    const fechaHasta = document.getElementById('calFechaHasta')?.value || new Date().toISOString().split('T')[0];

    let filtrados = (tickets || []).filter(t => {
        const fecha = t.creation || t.created_at || '';
        const fechaSolo = fecha.split(' ')[0];
        return fechaSolo >= fechaDesde && fechaSolo <= fechaHasta;
    });

    const rechazadas = filtrados.filter(t => esRechazado(t));
    const reabiertas = filtrados.filter(t => esReabierto(t) && !esRechazado(t)); // Priorizar rechazado si ambos
    const bienRegistradas = filtrados.filter(t => !esRechazado(t) && !esReabierto(t));
    
    window.calidadGroups = {
        bienRegistradas: bienRegistradas,
        rechazadas: rechazadas,
        reabiertas: reabiertas
    };

    const total = filtrados.length;
    const porcRechazadas = total > 0 ? ((rechazadas.length / total) * 100).toFixed(1) : "0.0";
    const porcReabiertas = total > 0 ? ((reabiertas.length / total) * 100).toFixed(1) : "0.0";
    
    // Fórmula: 100% - (% Rechazadas + % Reabiertas)
    let porcBienVal = (100 - (parseFloat(porcRechazadas) + parseFloat(porcReabiertas)));
    if (porcBienVal < 0) porcBienVal = 0;
    const porcBien = porcBienVal.toFixed(1);

    return { 
        total,
        bienRegistradas: bienRegistradas.length, 
        rechazadas: rechazadas.length, 
        reabiertas: reabiertas.length, 
        porcBien,
        porcRechazadas,
        porcReabiertas
    };
}

function renderCalidadTable() {
    // Verificación de seguridad: solo renderizar si el módulo está visible
    const view = document.getElementById('metricas-view');
    if (!view || view.style.display === 'none') return;

    const data = calcularMetricasCalidad(window.globalTickets || []);
    
    const elBien = document.getElementById('valBienRegistradas');
    const elRechazadas = document.getElementById('valRechazadas');
    const elReabiertas = document.getElementById('valReabiertas');
    
    if (elBien) elBien.innerText = `${data.porcBien}%`;
    if (elRechazadas) elRechazadas.innerText = `${data.porcRechazadas}%`;
    if (elReabiertas) elReabiertas.innerText = `${data.porcReabiertas}%`;

    // Hacer los números clickeables
    [elBien, elRechazadas, elReabiertas].forEach(el => {
        if (el) {
            el.style.cursor = "pointer";
            el.style.textDecoration = "underline";
        }
    });

    if (elBien) elBien.onclick = () => abrirDrawerCalidad("Tickets Bien Registrados", window.calidadGroups.bienRegistradas);
    if (elRechazadas) elRechazadas.onclick = () => abrirDrawerCalidad("Tickets Rechazados", window.calidadGroups.rechazadas);
    if (elReabiertas) elReabiertas.onclick = () => abrirDrawerCalidad("Tickets Reabiertos", window.calidadGroups.reabiertas);
}

// Inicialización de filtros y eventos
document.addEventListener('DOMContentLoaded', () => {
    const btnAplicar = document.getElementById('btnAplicarCal');
    const btnBorrar = document.getElementById('btnBorrarCal');
    const btnExportar = document.getElementById('btnExportarCal');
    
    const fechaDesdeInput = document.getElementById('calFechaDesde');
    const fechaHastaInput = document.getElementById('calFechaHasta');
    
    if (fechaDesdeInput) fechaDesdeInput.value = '2026-05-01';
    if (fechaHastaInput) fechaHastaInput.value = new Date().toISOString().split('T')[0];

    btnAplicar?.addEventListener('click', renderCalidadTable);
    btnBorrar?.addEventListener('click', () => {
        if (fechaDesdeInput) fechaDesdeInput.value = '2026-05-01';
        if (fechaHastaInput) fechaHastaInput.value = new Date().toISOString().split('T')[0];
        renderCalidadTable();
    });

    btnExportar?.addEventListener('click', exportarCalidadExcel);
});

async function exportarCalidadExcel() {
    // Asegurar que XLSX esté cargado
    if (typeof XLSX === 'undefined') {
        try {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        } catch (e) {
            alert("Error al cargar la librería de Excel");
            return;
        }
    }

    const data = calcularMetricasCalidad(window.globalTickets || []);
    const hoy = new Date();
    const fechaTexto = hoy.getFullYear() + 
                       String(hoy.getMonth() + 1).padStart(2, '0') + 
                       String(hoy.getDate()).padStart(2, '0');
    const nombreArchivo = `Reporte_Calidad_${fechaTexto}.xlsx`;

    const wb = XLSX.utils.book_new();
    const wsData = [{
        "% Bien Registradas": `${data.porcBien}%`,
        "% Rechazadas": `${data.porcRechazadas}%`,
        "% Reabiertas": `${data.porcReabiertas}%`
    }];

    const ws = XLSX.utils.json_to_sheet(wsData);
    
    XLSX.utils.book_append_sheet(wb, ws, "Calidad");
    XLSX.writeFile(wb, nombreArchivo);
}

// Función para abrir el drawer (reutilizando lógica existente si es posible o creando nueva)
function abrirDrawerCalidad(titulo, tickets) {
    // Buscar si existe una función de renderizado de drawer global
    if (typeof renderDrawer === 'function') {
        renderDrawer(titulo, tickets);
    } else {
        alert(`${titulo}: ${tickets.length} tickets (Implementación del drawer no disponible)`);
    }
}

// Exportar función global
window.renderCalidadTable = renderCalidadTable;

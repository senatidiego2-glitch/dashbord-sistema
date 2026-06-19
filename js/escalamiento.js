
// ============================================
// LÓGICA PARA REPORTE DE ESCALAMIENTO A DESARROLLO
// ============================================

window.escalamientoGroups = {
    total: [],
    conTarea: [],
    sinTarea: []
};

function calcularMetricasEscalamiento(tickets) {
    const fechaDesde = document.getElementById('escFechaDesde')?.value || '2026-05-01';
    const fechaHasta = document.getElementById('escFechaHasta')?.value || new Date().toISOString().split('T')[0];

    let filtrados = tickets.filter(t => {
        const fecha = t.creation || t.created_at || '';
        const fechaSolo = fecha.split(' ')[0];
        const asignado = t.asignado_a || t.gestor; 

        return asignado && asignado.trim() !== '' && fechaSolo >= fechaDesde && fechaSolo <= fechaHasta;
    });

    const conTarea = filtrados.filter(t => (t.codigo_tarea || '').toString().trim() !== '');
    const sinTarea = filtrados.filter(t => (t.codigo_tarea || '').toString().trim() === '');
    
    window.escalamientoGroups = {
        total: filtrados,
        conTarea: conTarea,
        sinTarea: sinTarea
    };

    const porcCorrectos = filtrados.length > 0 ? ((conTarea.length / filtrados.length) * 100).toFixed(1) : 0;

    if (conTarea.length + sinTarea.length !== filtrados.length) {
        console.warn('⚠️ Advertencia: Inconsistencia en datos de escalamiento');
    }

    return { 
        totalEscalados: filtrados.length, 
        conTarea: conTarea.length, 
        sinTarea: sinTarea.length, 
        porcCorrectos 
    };
}

function renderEscalamientoTable() {
    // Verificación de seguridad: solo renderizar si el módulo está visible
    const view = document.getElementById('metricas-view');
    if (!view || view.style.display === 'none') return;

    const data = calcularMetricasEscalamiento(window.globalTickets);
    
    const elTotal = document.getElementById('valTotalEscalados');
    const elCorrectos = document.getElementById('valCorrectos');
    const elApoyados = document.getElementById('valApoyados');
    
    elTotal.innerText = data.totalEscalados;
    elCorrectos.innerText = data.conTarea;
    elApoyados.innerText = data.sinTarea;
    document.getElementById('valPorcCorrectos').innerText = `${data.porcCorrectos}%`;

    // Hacer los números clickeables
    [elTotal, elCorrectos, elApoyados].forEach(el => {
        el.style.cursor = "pointer";
        el.style.textDecoration = "underline";
    });

    elTotal.onclick = () => abrirDrawerEscalamiento("Total Incidencias Escaladas", window.escalamientoGroups.total);
    elCorrectos.onclick = () => abrirDrawerEscalamiento("Asignado al gestor pero con tarea", window.escalamientoGroups.conTarea);
    elApoyados.onclick = () => abrirDrawerEscalamiento("Asignado al gestor pero sin tarea", window.escalamientoGroups.sinTarea);
}

// Inicialización de filtros y eventos
document.addEventListener('DOMContentLoaded', () => {
    const btnAplicar = document.getElementById('btnAplicarEsc');
    const btnBorrar = document.getElementById('btnBorrarEsc');
    const btnExportar = document.getElementById('btnExportarEsc');
    
    const fechaDesdeInput = document.getElementById('escFechaDesde');
    const fechaHastaInput = document.getElementById('escFechaHasta');
    
    fechaDesdeInput.value = '2026-05-01';
    fechaHastaInput.value = new Date().toISOString().split('T')[0];

    btnAplicar?.addEventListener('click', renderEscalamientoTable);
    btnBorrar?.addEventListener('click', () => {
        fechaDesdeInput.value = '2026-05-01';
        fechaHastaInput.value = new Date().toISOString().split('T')[0];
        renderEscalamientoTable();
    });

    btnExportar?.addEventListener('click', exportarEscalamientoExcel);
});

function exportarEscalamientoExcel() {
    const data = calcularMetricasEscalamiento(window.globalTickets);
    const fechaTexto = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const nombreArchivo = `Reporte_Escalamiento_${fechaTexto}.xlsx`;

    const wb = XLSX.utils.book_new();
    const wsData = [{
        "Total Incidencias Escaladas": data.totalEscalados,
        "Asignado al gestor pero con tarea": data.conTarea,
        "Asignado al gestor pero sin tarea": data.sinTarea,
        "% Correctos": `${data.porcCorrectos}%`
    }];

    const ws = XLSX.utils.json_to_sheet(wsData);
    
    // Colores pastel
    const colors = ["C6EFCE", "BDD7EE", "FFEB9C", "FCE4D6"];
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
        const address = XLSX.utils.encode_col(C) + "1";
        if (ws[address]) {
            ws[address].s = { fill: { fgColor: { rgb: colors[C] } }, font: { bold: true } };
        }
    }

    XLSX.utils.book_append_sheet(wb, ws, "Escalamiento");
    XLSX.writeFile(wb, nombreArchivo);
}

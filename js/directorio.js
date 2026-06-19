// ============================================
// VARIABLES GLOBALES
// ============================================
let usuariosPersonalizados = [];
let usuariosEliminados = [];

// ============================================
// FUNCIONES DE PERSISTENCIA
// ============================================
function cargarDatosPersistentes() {
    const guardados = localStorage.getItem('usuariosPersonalizados');
    usuariosPersonalizados = guardados ? JSON.parse(guardados) : [];
    
    const eliminados = localStorage.getItem('usuariosEliminados');
    usuariosEliminados = eliminados ? JSON.parse(eliminados) : [];
}

function guardarUsuariosPersonalizados() {
    localStorage.setItem('usuariosPersonalizados', JSON.stringify(usuariosPersonalizados));
}

function guardarUsuariosEliminados() {
    localStorage.setItem('usuariosEliminados', JSON.stringify(usuariosEliminados));
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function mostrarNotificacion(mensaje, color) {
    const container = document.getElementById('notification-container');
    if (!container) return;
    
    const div = document.createElement('div');
    div.className = 'notification-glass';
    div.style.borderLeft = `3px solid ${color}`;
    div.innerHTML = `<div style="display: flex; align-items: center; gap: 10px;">
        <i class="fa-solid fa-circle-info" style="color: ${color};"></i>
        <span style="font-size: 0.85rem;">${mensaje}</span>
    </div>`;
    
    container.appendChild(div);
    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transform = 'translateX(40px)';
        setTimeout(() => div.remove(), 500);
    }, 3000);
}

// ============================================
// FUNCIONES PARA CERRAR MODAL CON ESC Y CLICK FUERA
// ============================================
function cerrarModalUsuarioSiClickFuera(event) {
    const modal = document.getElementById('modalUsuarioDetalle');
    if (event.target === modal) {
        window.cerrarModalUsuario();
    }
}

function cerrarModalUsuarioConEscape(event) {
    if (event.key === 'Escape') {
        const modal = document.getElementById('modalUsuarioDetalle');
        if (modal && modal.style.display === 'flex') {
            window.cerrarModalUsuario();
        }
    }
}

// ============================================
// RENDERIZAR TABLA DE USUARIOS
// ============================================
function renderNuevoDirectorio() {
    const tbody = document.getElementById('usuariosTableBodyNuevo');
    const tickets = window.globalTickets;
    if (!tbody || !Array.isArray(tickets)) return;

    cargarDatosPersistentes();

    const usersMap = {};
    
    // ============================================
    // 🔥 CAMBIO IMPORTANTE: Filtrar usuarios ELIMINADOS
    // ============================================
    
    // 1. Agregar usuarios personalizados (solo si NO están eliminados)
    usuariosPersonalizados.forEach(user => {
        if (!usuariosEliminados.includes(user.email)) {
            usersMap[user.email] = {
                email: user.email,
                nombre: user.nombre,
                revision: 0, pendientes: 0, escaladas: 0
            };
        }
    });
    
    // 2. Agregar usuarios de tickets (solo si NO están eliminados)
    tickets.forEach(t => {
        let assignStr = t._assign ? t._assign : 'Sin Asignar';
        if (typeof assignStr === 'string' && assignStr.startsWith('[')) {
            try { assignStr = JSON.parse(assignStr)[0]; } catch(e) {}
        }
        
        // 🔥 CLAVE: Saltar este usuario si está en la lista de eliminados
        if (usuariosEliminados.includes(assignStr)) return;
        
        if (!usersMap[assignStr]) {
            usersMap[assignStr] = {
                email: assignStr,
                nombre: assignStr.split('@')[0].replace(/\./g, ' '),
                revision: 0, pendientes: 0, escaladas: 0
            };
        }
        usersMap[assignStr].escaladas++;
        if (t.estado === 'Revisando') usersMap[assignStr].revision++;
        else if (['Abierto', 'Pendiente de Confirmacion'].includes(t.estado)) usersMap[assignStr].pendientes++;
    });

    const searchTerm = document.getElementById('searchUsuarioDirectorio')?.value.toLowerCase() || '';
    const excluidos = ['carlosp', 'henrye', 'aaronl'];
    
    let usersArray = Object.values(usersMap)
        .filter(u => u.email.toLowerCase().includes(searchTerm))
        .filter(u => !excluidos.includes(u.email.split('@')[0].toLowerCase()));

    tbody.innerHTML = '';
    
    if (usersArray.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="padding: 40px; text-align: center; color: #64748b;">
            <i class="fa-solid fa-users-slash" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
            No hay usuarios para mostrar
        </td></tr>`;
        return;
    }
    
    usersArray.forEach(u => {
        const tr = document.createElement('tr');
        tr.style.cursor = "pointer";
        tr.classList.add('row-usuario');

        const nombreLimpio = u.email.split('@')[0].replace(/\./g, ' ');
        const nombreFormateado = u.nombre || (nombreLimpio.charAt(0).toUpperCase() + nombreLimpio.slice(1));

        tr.addEventListener('click', () => window.abrirModalUsuario(u.email, nombreFormateado));

        tr.innerHTML = `
            <td style="padding: 12px;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div class="user-avatar">${escapeHtml(nombreFormateado.charAt(0))}</div>
                    <div>
                        <span style="color: #4ade80; font-weight: 500;">${escapeHtml(nombreFormateado)}</span><br>
                        <span style="font-size: 0.7rem; color: #64748b;">${escapeHtml(u.email)}</span>
                    </div>
                </div>
            </td>
            <td style="text-align: center;"><span class="count-bubble-revision ${u.revision > 0 ? 'active' : ''}">${u.revision}</span></td>
            <td style="text-align: center; font-weight: bold; color: #fff;">${u.escaladas}</td>
            <td style="text-align: center;"><span class="count-bubble-pendientes ${u.pendientes > 0 ? 'active' : ''}">${u.pendientes}</span></td>
        `;
        tbody.appendChild(tr);
    });
    
    initSeleccionUsuario();
}

// ============================================
// SELECCIÓN DE FILAS
// ============================================
function initSeleccionUsuario() {
    document.querySelectorAll('.row-usuario').forEach(fila => {
        fila.removeEventListener('click', handleRowClick);
        fila.addEventListener('click', handleRowClick);
    });
}

function handleRowClick(e) {
    const fila = e.currentTarget;
    document.querySelectorAll('.row-usuario').forEach(row => {
        row.classList.remove('selected');
        row.style.background = '';
        row.style.borderLeft = '';
    });
    fila.classList.add('selected');
    fila.style.background = 'rgba(59, 130, 246, 0.15)';
    fila.style.borderLeft = '3px solid #3b82f6';
    e.stopPropagation();
}

// ============================================
// AGREGAR USUARIO
// ============================================
function abrirModalAgregarUsuario() {
    const modal = document.getElementById('modalAgregarUsuario');
    if (!modal) return;
    document.getElementById('agregarNombre').value = '';
    document.getElementById('agregarEmail').value = '';
    document.getElementById('errorAgregar').style.display = 'none';
    modal.style.display = 'flex';
}

function cerrarModalAgregarUsuario() {
    document.getElementById('modalAgregarUsuario').style.display = 'none';
}

function guardarAgregarUsuario() {
    const nombre = document.getElementById('agregarNombre').value.trim();
    const email = document.getElementById('agregarEmail').value.trim();
    const errorDiv = document.getElementById('errorAgregar');
    
    if (!nombre || !email) {
        errorDiv.textContent = '⚠️ Todos los campos son obligatorios';
        errorDiv.style.display = 'block';
        return;
    }
    if (!email.includes('@')) {
        errorDiv.textContent = '⚠️ Ingrese un email válido';
        errorDiv.style.display = 'block';
        return;
    }
    if (usuariosPersonalizados.some(u => u.email === email)) {
        errorDiv.textContent = '⚠️ Este usuario ya existe';
        errorDiv.style.display = 'block';
        return;
    }
    
    usuariosPersonalizados.push({ email, nombre });
    usuariosEliminados = usuariosEliminados.filter(e => e !== email);
    guardarUsuariosPersonalizados();
    guardarUsuariosEliminados();
    renderNuevoDirectorio();
    cerrarModalAgregarUsuario();
    mostrarNotificacion(`✅ Usuario "${nombre}" agregado`, '#10b981');
}

// ============================================
// EDITAR USUARIO
// ============================================
let usuarioEditando = null;

function abrirModalEditarUsuario() {
    const fila = document.querySelector('.row-usuario.selected');
    if (!fila) {
        mostrarNotificacion('⚠️ Selecciona un usuario primero', '#f59e0b');
        return;
    }
    
    const emailSpan = fila.querySelector('td:first-child span:last-child');
    const nombreDiv = fila.querySelector('td:first-child span:first-child');
    const email = emailSpan ? emailSpan.textContent.trim() : '';
    const nombreActual = nombreDiv ? nombreDiv.textContent.trim() : '';
    
    const existente = usuariosPersonalizados.find(u => u.email === email);
    usuarioEditando = existente || { email, nombre: nombreActual };
    
    document.getElementById('editarNombre').value = usuarioEditando.nombre;
    document.getElementById('editarEmail').value = usuarioEditando.email;
    document.getElementById('errorEditar').style.display = 'none';
    document.getElementById('modalEditarUsuario').style.display = 'flex';
}

function cerrarModalEditarUsuario() {
    document.getElementById('modalEditarUsuario').style.display = 'none';
    usuarioEditando = null;
}

function guardarEditarUsuario() {
    const nuevoNombre = document.getElementById('editarNombre').value.trim();
    const nuevoEmail = document.getElementById('editarEmail').value.trim();
    const errorDiv = document.getElementById('errorEditar');
    
    if (!nuevoNombre || !nuevoEmail) {
        errorDiv.textContent = '⚠️ Todos los campos son obligatorios';
        errorDiv.style.display = 'block';
        return;
    }
    if (!nuevoEmail.includes('@')) {
        errorDiv.textContent = '⚠️ Email inválido';
        errorDiv.style.display = 'block';
        return;
    }
    if (!usuarioEditando) {
        errorDiv.textContent = '⚠️ Error: No hay usuario seleccionado';
        errorDiv.style.display = 'block';
        return;
    }
    
    // Si cambió el email, verificar que no exista
    if (nuevoEmail !== usuarioEditando.email && usuariosPersonalizados.some(u => u.email === nuevoEmail)) {
        errorDiv.textContent = '⚠️ Ya existe un usuario con ese email';
        errorDiv.style.display = 'block';
        return;
    }
    
    // Eliminar el antiguo y agregar el nuevo
    usuariosPersonalizados = usuariosPersonalizados.filter(u => u.email !== usuarioEditando.email);
    usuariosPersonalizados.push({ email: nuevoEmail, nombre: nuevoNombre });
    usuariosEliminados = usuariosEliminados.filter(e => e !== nuevoEmail);
    
    guardarUsuariosPersonalizados();
    guardarUsuariosEliminados();
    renderNuevoDirectorio();
    cerrarModalEditarUsuario();
    mostrarNotificacion(`✅ Usuario "${nuevoNombre}" actualizado`, '#10b981');
}

// ============================================
// ELIMINAR USUARIO
// ============================================
let usuarioAEliminar = null;

function abrirModalEliminarUsuario() {
    const fila = document.querySelector('.row-usuario.selected');
    if (!fila) {
        mostrarNotificacion('⚠️ Selecciona un usuario primero', '#f59e0b');
        return;
    }
    
    const emailSpan = fila.querySelector('td:first-child span:last-child');
    const nombreDiv = fila.querySelector('td:first-child span:first-child');
    const email = emailSpan ? emailSpan.textContent.trim() : '';
    const nombre = nombreDiv ? nombreDiv.textContent.trim() : '';
    
    usuarioAEliminar = { email, nombre };
    
    document.getElementById('eliminarInfo').innerHTML = `
        <div style="background: rgba(239, 68, 68, 0.1); padding: 15px; border-radius: 10px; margin: 10px 0;">
            <p><strong>Usuario:</strong> ${escapeHtml(nombre)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        </div>
        <p style="color: #f87171;">⚠️ El usuario desaparecerá de esta lista. Podrás restaurarlo más tarde.</p>
    `;
    document.getElementById('modalEliminarUsuario').style.display = 'flex';
}

function cerrarModalEliminarUsuario() {
    document.getElementById('modalEliminarUsuario').style.display = 'none';
    usuarioAEliminar = null;
}

function confirmarEliminarUsuario() {
    if (!usuarioAEliminar) return;
    
    const email = usuarioAEliminar.email;
    
    // Eliminar de personalizados
    usuariosPersonalizados = usuariosPersonalizados.filter(u => u.email !== email);
    
    // Agregar a lista negra
    if (!usuariosEliminados.includes(email)) {
        usuariosEliminados.push(email);
    }
    
    guardarUsuariosPersonalizados();
    guardarUsuariosEliminados();
    renderNuevoDirectorio();
    
    // Limpiar selección
    document.querySelectorAll('.row-usuario').forEach(row => {
        row.classList.remove('selected');
        row.style.background = '';
        row.style.borderLeft = '';
    });
    
    mostrarNotificacion(`✅ Usuario "${usuarioAEliminar.nombre}" eliminado`, '#10b981');
    cerrarModalEliminarUsuario();
}

function restaurarTodosLosUsuarios() {
    const cantidad = usuariosEliminados.length;
    if (cantidad === 0) {
        mostrarNotificacion('ℹ️ No hay usuarios eliminados', '#3b82f6');
        return;
    }
    usuariosEliminados = [];
    guardarUsuariosEliminados();
    renderNuevoDirectorio();
    mostrarNotificacion(`✅ Se han restaurado ${cantidad} usuario(s)`, '#10b981');
}

// ============================================
// MODAL DE INCIDENCIAS DEL USUARIO (CON ORDENAMIENTO Y CIERRE)
// ============================================
window.abrirModalUsuario = function(email, nombre) {
    const modal = document.getElementById('modalUsuarioDetalle');
    const titulo = document.getElementById('modalUsuarioNombre');
    const contenido = document.getElementById('modalUsuarioContenido');
    
    if (!modal) return;
    titulo.innerText = `Todas las Incidencias Asignadas a: ${nombre}`;
    modal.style.display = 'flex';

    // Agregar event listeners para cerrar con ESC y clic fuera
    setTimeout(() => {
        document.addEventListener('click', cerrarModalUsuarioSiClickFuera);
        document.addEventListener('keydown', cerrarModalUsuarioConEscape);
    }, 100);

    const tickets = window.globalTickets || [];
    let filtrados = tickets.filter(t => {
        const assigned = (t._assign || "").toLowerCase();
        return assigned.includes(email.toLowerCase());
    });
    
    // Ordenar por fecha descendente (más reciente primero)
    filtrados.sort((a, b) => (b.creation || b.created_at || '').localeCompare(a.creation || a.created_at || ''));

    const totalRevisando = filtrados.filter(t => t.estado === 'Revisando').length;
    const totalEscaladas = filtrados.length;
    const totalPendientes = filtrados.filter(t => ['Abierto', 'Pendiente de Confirmacion'].includes(t.estado)).length;

    let html = `
        <div class="glass" style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 15px; padding: 20px; margin-bottom: 20px; background: rgba(30, 41, 59, 0.5);">
            <div><span style="color: #94a3b8; font-size: 0.75rem;">Usuario:</span><br><b style="color: #4ade80;">${escapeHtml(email)}</b></div>
            <div style="text-align: center;"><span style="color: #94a3b8; font-size: 0.75rem;">Revisando:</span><br><b style="font-size: 1.2rem;">${totalRevisando}</b></div>
            <div style="text-align: center;"><span style="color: #94a3b8; font-size: 0.75rem;">Total:</span><br><b style="font-size: 1.2rem;">${totalEscaladas}</b></div>
            <div style="text-align: center;"><span style="color: #94a3b8; font-size: 0.75rem;">Pendientes:</span><br><b style="font-size: 1.2rem;">${totalPendientes}</b></div>
        </div>

        <div style="display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap;">
            <button id="btnOrdenarFechaDesc" class="glass" style="padding: 5px 12px; border: 1px solid #4ade80; color: #4ade80; cursor: pointer;">
                📅 Más recientes primero
            </button>
            <button id="btnOrdenarFechaAsc" class="glass" style="padding: 5px 12px; color: #94a3b8; cursor: pointer;">
                📅 Más antiguos primero
            </button>
            <button id="btnOrdenarEstado" class="glass" style="padding: 5px 12px; color: #94a3b8; cursor: pointer;">
                🔄 Por estado
            </button>
            <span style="color: #94a3b8;">Total: <b style="color: #fff;">${filtrados.length}</b> incidencias</span>
        </div>

        <!-- CONTENEDOR CON SCROLL HORIZONTAL Y VERTICAL -->
        <div style="width: 100%; overflow-x: auto; overflow-y: auto; max-height: 450px; border-radius: 12px;">
            <table class="tickets-table" style="min-width: 800px; width: 100%; border-collapse: collapse;">
                <thead style="position: sticky; top: 0; background: #1e293b; z-index: 10;">
                    <tr>
                        <th style="padding: 12px; text-align: left;">ID</th>
                        <th style="padding: 12px; text-align: left; min-width: 200px;">Asunto</th>
                        <th style="padding: 12px; text-align: left;">Tipo</th>
                        <th style="padding: 12px; text-align: left;">Estado</th>
                        <th style="padding: 12px; text-align: left;">Sucursal</th>
                        <th style="padding: 12px; text-align: left; min-width: 100px;">Fecha</th>
                        <th style="padding: 12px; text-align: left; min-width: 140px;">Gestor</th>
                        <th style="padding: 12px; text-align: center;">Acciones</th>
                    </tr>
                </thead>
                <tbody id="tbodyModalUsuario">
                    ${renderFilasModal(filtrados)}
                </tbody>
            </table>
        </div>
    `;
    contenido.innerHTML = html;
    
    // Función para actualizar tabla
    function actualizarTabla(ticketsOrdenados) {
        const tbody = document.getElementById('tbodyModalUsuario');
        if (tbody) tbody.innerHTML = renderFilasModal(ticketsOrdenados);
    }
    
    // Botones de ordenamiento
    document.getElementById('btnOrdenarFechaDesc')?.addEventListener('click', () => {
        const ordenados = [...filtrados].sort((a, b) => 
            (b.creation || b.created_at || '').localeCompare(a.creation || a.created_at || ''));
        actualizarTabla(ordenados);
        resaltarBoton('btnOrdenarFechaDesc');
    });
    
    document.getElementById('btnOrdenarFechaAsc')?.addEventListener('click', () => {
        const ordenados = [...filtrados].sort((a, b) => 
            (a.creation || a.created_at || '').localeCompare(b.creation || b.created_at || ''));
        actualizarTabla(ordenados);
        resaltarBoton('btnOrdenarFechaAsc');
    });
    
    document.getElementById('btnOrdenarEstado')?.addEventListener('click', () => {
        const ordenEstados = { 'Revisando': 1, 'Abierto': 2, 'Pendiente de Confirmacion': 3, 'Pendiente de Informacion': 4, 'Resuelto': 5, 'Cerrado': 6 };
        const ordenados = [...filtrados].sort((a, b) => (ordenEstados[a.estado] || 99) - (ordenEstados[b.estado] || 99));
        actualizarTabla(ordenados);
        resaltarBoton('btnOrdenarEstado');
    });
    
    function resaltarBoton(activo) {
        ['btnOrdenarFechaDesc', 'btnOrdenarFechaAsc', 'btnOrdenarEstado'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                if (id === activo) {
                    btn.style.borderColor = '#4ade80';
                    btn.style.color = '#4ade80';
                } else {
                    btn.style.borderColor = 'rgba(255,255,255,0.1)';
                    btn.style.color = '#94a3b8';
                }
            }
        });
    }
};

function renderFilasModal(tickets) {
    if (!tickets.length) return `<td><td colspan="8" style="text-align:center; padding:20px;">No hay incidencias<\/td><\/tr>`;
    
    return tickets.map(t => {
        const badgeColor = t.estado === 'Resuelto' ? '#22c55e' : (t.estado === 'Revisando' ? '#eab308' : '#ef4444');
        const fecha = (t.creation || t.created_at || '').split(' ')[0];
        const hora = (t.creation || t.created_at || '').split(' ')[1] || '';
        
        return `<tr style="cursor: pointer;" onclick="verDetalle('${t.name}')">
            <td><b style="color: #3b82f6;">${escapeHtml(t.name || t.id)}<\/b><\/td>
            <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(t.asunto || '')}">${escapeHtml(t.asunto || '---')}<\/td>
            <td><i class="fa-solid fa-laptop-code" style="margin-right: 5px; color: #a855f7;"><\/i> ${escapeHtml(t.tipo_de_problema || 'ERP')}<\/td>
            <td><span style="background: ${badgeColor}22; color: ${badgeColor}; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem;">${escapeHtml(t.estado)}<\/span><\/td>
            <td>${escapeHtml(t.sucursal || 'Central')}<\/td>
            <td style="color: #94a3b8; font-size: 0.8rem;">${fecha}<br><span style="font-size: 0.7rem;">${hora}<\/span><\/td>
            <td style="font-style: italic;">${escapeHtml(t.gestor || 'Sin gestor')}<\/td>
            <td style="text-align: center;"><i class="fa-regular fa-eye"><\/i><\/td>
        <\/tr>`;
    }).join('');
}

// Función para cerrar modal (con limpieza de event listeners)
window.cerrarModalUsuario = function() {
    const modal = document.getElementById('modalUsuarioDetalle');
    if (modal) {
        modal.style.display = 'none';
        // Remover event listeners para evitar duplicados
        document.removeEventListener('click', cerrarModalUsuarioSiClickFuera);
        document.removeEventListener('keydown', cerrarModalUsuarioConEscape);
    }
};

// ============================================
// INICIALIZACIÓN
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    cargarDatosPersistentes();
    
    // Botones del directorio
    document.getElementById('addUserBtn')?.addEventListener('click', abrirModalAgregarUsuario);
    document.getElementById('editUserBtn')?.addEventListener('click', abrirModalEditarUsuario);
    document.getElementById('deleteUserBtn')?.addEventListener('click', abrirModalEliminarUsuario);
    
    // Botón restaurar (crearlo si no existe)
    const filterBar = document.querySelector('.filter-bar-directorio');
    if (filterBar && !document.getElementById('restaurarUsuariosBtn')) {
        const btn = document.createElement('button');
        btn.id = 'restaurarUsuariosBtn';
        btn.className = 'glass-select';
        btn.style.background = '#10b981';
        btn.style.color = 'white';
        btn.innerHTML = '<i class="fa-solid fa-arrow-rotate-left"></i> Restaurar Usuarios';
        btn.onclick = restaurarTodosLosUsuarios;
        filterBar.appendChild(btn);
    } else {
        document.getElementById('restaurarUsuariosBtn')?.addEventListener('click', restaurarTodosLosUsuarios);
    }
    
    // Navegación y filtros
    const navUsuarios = document.querySelector('.sidebar-nav .nav-item[data-target="usuarios-view"]');
    if (navUsuarios) navUsuarios.addEventListener('click', () => setTimeout(renderNuevoDirectorio, 100));
    document.getElementById('searchUsuarioDirectorio')?.addEventListener('input', renderNuevoDirectorio);
    document.getElementById('ocultarRetiradosDirectorio')?.addEventListener('change', renderNuevoDirectorio);
});
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { wrapper } = require('axios-cookiejar-support');
const { CookieJar } = require('tough-cookie');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');

process.on('unhandledRejection', (reason, promise) => {
    console.error('UNHANDLED REJECTION:', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION:', err?.message || err);
});

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*" }
});

app.use(express.json({ limit: '10mb' }));
app.use(cors());

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

app.use(express.static(__dirname));

app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(__dirname, 'images', 'favicon.ico'));
});

const ERP_URL = 'https://recursos-humanos-erp.shalom.com.pe';
let USER = process.env.ERP_USER || 'soporte@overskull.pe';
let PASS = process.env.ERP_PASS || '.Soporte2026.';

let client = null;
let loggedIn = false;
let loginTimestamp = null;
let loginPromise = null;

const cache = {
    tickets: { data: null, ts: 0 },
    remoto: { data: null, ts: 0 }
};

// ============================================
// SISTEMA DE COMENTARIOS ROTATIVOS (SIN "Buenas tardes" repetido)
// ============================================

let ultimoIndiceComentario = new Map();

const COMENTARIOS_POR_ESTADO = {
    "Abrir/Abierto": [
        "Buenas tardes, sea ha escalado con el gestor para que se realice la revisión de lo reportado"
    ],
    "Trabajando": [
        "Buenas tardes, el equipo de programación ya está trabajando en la tarea."
    ],
    "Pendiente de revisar": [
        "Buenas tardes, la incidencia se encuentra en etapas de pruebas antes que pase a producción"
    ],
    "En QA": [
        "Buenas tardes, la incidencia se encuentra en etapas de pruebas antes que pase a producción"
    ],
    "Rechazado por Mal Detalle": [
        "Buenas tardes, sea ha escalado con el gestor para que se realice la revisión de lo reportado"
    ],
    "Observado": [
        "Buenas tardes, se está dando prioridad al caso para su respectiva solución"
    ],
    "Aprobado para Subir": [
        "La incidencia se encuentra en la etapa final de ajustes por parte del área de programación, a fin de brindar una pronta solución."
    ],
    "Pendiente de Pull": [
        "Buenas tardes, los cambios serán reflejados al día siguiente",
        "Buenas se ha encontrado en observaciones al momento de la subida de cambios, se está agilizando la subida inmediatamente"
    ],
    "Cambios Subidos": [
        "Buenas tardes, se realizó la corrección de la incidencia. Por favor validar y confirmar."
    ],
    "Atrasado": [
        "Buenas tardes, la tarea ha pasado la fecha límite y estamos trabajando en reprogramarla."
    ],
    "Completado": [
        "Buenas tardes la incidencia ha sido corregida, verificarlo y brindar su confirmación"
    ],
    "Cancelado": [
        "Copiar el comentario del gestor y se envía el comentario mediante la incidencia"
    ]
};

function obtenerComentarioRotativo(estadoTarea, ticketId) {
    const comentarios = COMENTARIOS_POR_ESTADO[estadoTarea];
    
    if (!comentarios || comentarios.length === 0) {
        return `se ha actualizado el estado de su incidencia a: ${estadoTarea}`;
    }
    
    const key = `${ticketId}-${estadoTarea}`;
    let ultimoIndice = ultimoIndiceComentario.get(key) || -1;
    const siguienteIndice = (ultimoIndice + 1) % comentarios.length;
    ultimoIndiceComentario.set(key, siguienteIndice);
    
    return comentarios[siguienteIndice];
}

function createClient() {
    const jar = new CookieJar();
    client = wrapper(axios.create({
        jar,
        withCredentials: true,
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json, text/plain, */*',
            'Origin': ERP_URL,
            'Referer': `${ERP_URL}/app/login`,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000,
        validateStatus: function(status) {
            return status < 500;
        }
    }));
}

async function frappeGet(url, config) {
    if (!loggedIn || !client) await login();
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const timeout = config?.timeout || 15000;
            return await client.get(url, { ...config, timeout });
        } catch (e) {
            const status = e.response?.status;
            const isRetryable = !status || status === 401 || status === 403 || status === 429 || status === 413
                || e.code === 'ECONNREFUSED' || e.code === 'ENOTFOUND' || e.code === 'ETIMEDOUT' || e.code === 'ECONNABORTED';
            if (isRetryable && attempt < 3) {
                console.log(`   → FrappeGet intento ${attempt} falló (${e.code || status}), relogueando...`);
                loggedIn = false;
                client = null;
                await new Promise(r => setTimeout(r, 2000 * attempt));
                await login();
            } else {
                throw e;
            }
        }
    }
}

async function login(intentos = 0) {
    if (loginPromise) return loginPromise;
    loginPromise = (async () => {
        try {
            createClient();

            const params = new URLSearchParams();
            params.append('usr', USER);
            params.append('pwd', PASS);

            console.log(`\n🔄 Intentando login en ${ERP_URL} con usuario ${USER}...`);
            console.log(`   Enviando credenciales...`);

            const response = await client.post(`${ERP_URL}/api/method/login`, params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 15000
            });

            console.log(`   Status de respuesta: ${response.status}`);

            if (response.status === 200 && response.data.message) {
                loggedIn = true;
                loginTimestamp = Date.now();
                console.log('✅ Login correcto en ERP');
                console.log(`   Usuario: ${response.data.full_name || USER}`);
                return response.data;
            } else if (response.status === 200 && response.data.exc) {
                throw new Error(`Error del ERP: ${response.data.exc}`);
            } else if (response.status !== 200) {
                throw new Error(`Status ${response.status}: ${JSON.stringify(response.data).substring(0, 200)}`);
            }

            loggedIn = true;
            loginTimestamp = Date.now();
            return response.data;
        } catch (e) {
            loggedIn = false;
            client = null;
            console.error('❌ Error en login ERP (intento ' + (intentos + 1) + ')');
            console.error('   MENSAJE:', e.message);
            if (intentos < 3) {
                const espera = Math.min(2000 * Math.pow(2, intentos), 10000);
                console.log(`   Reintentando en ${espera}ms...`);
                loginPromise = null;
                await new Promise(r => setTimeout(r, espera));
                return login(intentos + 1);
            }
            throw e;
        } finally {
            loginPromise = null;
        }
    })();
    return loginPromise;
}

// Login automático al iniciar el servidor (reintenta hasta lograrlo)
(async function loginAlIniciar() {
    console.log('🔄 Intentando login automático al ERP...');
    while (true) {
        try {
            await login();
            console.log('✅ Sesión ERP establecida al iniciar');
            setInterval(verificarTicketsNuevos, 10000);
            console.log('🔄 Verificación automática cada 10 segundos');
            break;
        } catch (e) {
            console.error('❌ Login inicial falló, reintentando en 10s...');
            await new Promise(r => setTimeout(r, 10000));
        }
    }
})();

// Keep-alive: cada 5 minutos verifica que la sesión siga activa
setInterval(async () => {
    if (!loggedIn || !client) {
        console.log('🔌 Sesión perdida, reconectando...');
        try { await login(); } catch(e) { console.error('Keep-alive falló:', e.message); }
        return;
    }
    try {
        const resp = await client.get(`${ERP_URL}/api/method/frappe.auth.get_logged_user`, { timeout: 8000 });
        if (resp.status === 200) console.log('💚 Sesión ERP activa');
        else { loggedIn = false; client = null; await login(); }
    } catch (e) {
        console.log('💔 Sesión ERP expiró, relogueando...');
        loggedIn = false;
        client = null;
        try { await login(); } catch(ex) { console.error('Re-login falló:', ex.message); }
    }
}, 300000);

console.log('=== ESTE ES EL SERVER BUENO ===', __filename);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/ping', (req, res) => {
    res.json({ ok: true, msg: 'server vivo' });
});

app.get('/api/status', async (req, res) => {
    try {
        const statusInfo = {
            serverOk: true,
            loginStatus: loggedIn,
            erpUrl: ERP_URL,
            user: USER,
            passLength: PASS.length,
            clientExists: !!client,
            timestamp: new Date().toISOString()
        };

        if (!loggedIn || !client) {
            try {
                await login();
                statusInfo.loginSuccess = true;
                statusInfo.message = 'Conexión al ERP exitosa';
            } catch (loginError) {
                statusInfo.loginSuccess = false;
                statusInfo.loginError = loginError.message;
                statusInfo.errorDetail = loginError.response?.data || 'Sin detalles';
            }
        } else {
            statusInfo.loginSuccess = true;
            statusInfo.message = 'Conexión al ERP activa';
        }

        res.json(statusInfo);
    } catch (e) {
        res.status(500).json({
            error: 'Error en diagnóstico',
            message: e.message
        });
    }
});

async function fetchTickets() {
    if (!loggedIn || !client) await login();
    
    const resourceName = encodeURIComponent('Soporte Sistemas');
    const allTickets = [];
    let limit = 500;
    let offset = 0;
    let hasMore = true;
    
    console.log('🔄 Iniciando carga masiva de tickets con paginación...');
    
    while (hasMore) {
        console.log(`   Cargando tickets offset ${offset} (límite ${limit})...`);
        
        const response = await frappeGet(`${ERP_URL}/api/resource/${resourceName}`, {
            params: {
                fields: JSON.stringify(['*']),
                filters: JSON.stringify([["creation", ">=", "2026-01-01"]]),
                limit_start: offset,
                limit_page_length: limit,
                order_by: 'creation desc'
            },
            timeout: 30000
        });
        
        if (response.status >= 400) {
            throw new Error(`ERP status ${response.status}: ${JSON.stringify(response.data).substring(0, 200)}`);
        }
        
        const ticketsChunk = response?.data?.data || [];
        console.log(`      → Recibidos ${ticketsChunk.length} tickets`);
        
        if (ticketsChunk.length === 0) {
            hasMore = false;
            break;
        }
        
        allTickets.push(...ticketsChunk);
        
        // Si recibimos menos de 'limit', es el último lote
        if (ticketsChunk.length < limit) {
            hasMore = false;
        } else {
            offset += limit;
        }
        
        // Pequeña pausa para no sobrecargar el ERP
        await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    console.log(`✅ Carga completada: ${allTickets.length} tickets totales`);
    cache.tickets = { data: allTickets, ts: Date.now() };
    return allTickets;
}

app.get('/api/tickets', async (req, res) => {
    // Si hay caché y tiene menos de 5 minutos, usarla
    if (cache.tickets.data && (Date.now() - cache.tickets.ts) < 300000) {
        console.log(`📦 Sirviendo desde caché: ${cache.tickets.data.length} tickets`);
        res.json(cache.tickets.data);
        // Refrescar en segundo plano
        fetchTickets().catch(e => console.error('Error refrescando tickets:', e.message));
        return;
    }
    
    try {
        const tickets = await fetchTickets();
        res.json(tickets);
    } catch (e) {
        const status = e.response?.status || 500;
        let detail = e.response?.data ? JSON.stringify(e.response.data).substring(0,500) : e.message;
        
        if (status === 401 || status === 403 || e.code === 'ETIMEDOUT' || e.code === 'ECONNABORTED' || e.code === 'ECONNREFUSED') {
            loggedIn = false;
            client = null;
        }
        
        if (cache.tickets.data) {
            console.log('   → Sirviendo caché de tickets (error en refresh)');
            return res.json(cache.tickets.data);
        }
        
        return res.status(status).json({
            error: 'Error obteniendo tickets del ERP',
            detail,
            status,
            suggestion: 'Ve a Configuración para verificar conexión',
            timestamp: new Date().toISOString()
        });
    }
});

// Endpoint ligero para alertas (solo campos esenciales, tickets recientes)
app.get('/api/tickets/alertas', async (req, res) => {
    try {
        if (!loggedIn || !client) await login();
        const resourceName = encodeURIComponent('Soporte Sistemas');
        const hoy = new Date();
        const hace24h = new Date(hoy.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const response = await frappeGet(`${ERP_URL}/api/resource/${resourceName}`, {
            params: {
                fields: JSON.stringify(['name', 'estado', 'confirmacion_usuario', 'modified', 'asunto', 'owner', 'creation', '_comments']),
                filters: JSON.stringify([["modified", ">=", hace24h]]),
                limit_page_length: 1000,
                order_by: 'modified desc'
            },
            timeout: 15000
        });
        const tickets = response?.data?.data || [];
        res.json(tickets);
    } catch (e) {
        console.error('Error en alertas endpoint:', e.message);
        res.json([]);
    }
});

app.get('/api/get-primer-nombre', async (req, res) => {
    console.log('Recibiendo solicitud para owner:', req.query.owner);
    const { owner } = req.query;
    if (!owner) {
        return res.status(400).json({ error: 'Owner is required' });
    }

    try {
        const primerNombre = await obtenerPrimerNombre(owner);
        res.json({ primerNombre });
    } catch (e) {
        console.error('Error obteniendo primer nombre:', e.message);
        res.status(500).json({ error: 'No se pudo obtener el primer nombre del propietario' });
    }
});

async function obtenerPrimerNombre(ownerEmail) {
    try {
        if (!ownerEmail) return "Usuario";

        const response = await frappeGet(
            `${ERP_URL}/api/resource/User/${encodeURIComponent(ownerEmail)}`,
            { params: { fields: '["first_name"]' }, timeout: 15000 }
        );

        const firstName = response.data?.data?.first_name?.trim();
        return firstName || "Usuario";
    } catch (e) {
        console.error(`Error al obtener first_name:`, e.message);
        return "Usuario";
    }
}

// Endpoint para enviar comentario (CORREGIDO - sin duplicar "Buenas tardes")
app.post('/api/send-comment', async (req, res) => {
    const { ticketId, statusTarea, ownerEmail, mensajePersonalizado } = req.body || {};

    if (!ticketId || !statusTarea) {
        return res.status(400).json({ error: 'ticketId y statusTarea son obligatorios' });
    }

    try {
        if (!loggedIn || !client) {
            await login();
        }

        let primerNombre = "Usuario";
        let emailOwner = ownerEmail;
        
        if (!emailOwner) {
            const resourceName = encodeURIComponent('Soporte Sistemas');
            const ticketResponse = await frappeGet(`${ERP_URL}/api/resource/${resourceName}/${encodeURIComponent(ticketId)}`);
            emailOwner = ticketResponse.data?.data?.owner;
        }
        
        primerNombre = await obtenerPrimerNombre(emailOwner);
        
        let contenido;
        if (mensajePersonalizado) {
            contenido = mensajePersonalizado;
        } else {
            let mensajeBase = obtenerComentarioRotativo(statusTarea, ticketId);
            
            // Especial para Cancelado: buscar el último comentario del gestor
            if (statusTarea === "Cancelado") {
                try {
                    const resourceName = encodeURIComponent('Soporte Sistemas');
                    const ticketResponse = await frappeGet(`${ERP_URL}/api/resource/${resourceName}/${encodeURIComponent(ticketId)}`);
                    const ticketData = ticketResponse.data?.data;
                    const gestor = ticketData?.gestor;
                    const comments = typeof ticketData?._comments === 'string' ? JSON.parse(ticketData._comments) : (ticketData?._comments || []);
                    
                    // Buscar el último comentario que no sea del sistema y preferiblemente del gestor
                    const lastComment = comments.reverse().find(c => c.comment_email !== USER && (!gestor || c.comment_email === gestor || c.comment_by === gestor));
                    if (lastComment && lastComment.content) {
                        // Limpiar HTML del comentario del gestor
                        let textoGestor = lastComment.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                        mensajeBase = textoGestor;
                    }
                } catch (err) {
                    console.error("Error obteniendo comentario de gestor:", err.message);
                }
            }

            // Evitar duplicar "Buenas tardes"
            if (mensajeBase.toLowerCase().startsWith("buenas tardes")) {
                // Si ya empieza con Buenas tardes, solo agregamos el nombre intercalado o quitamos el inicio
                const mensajeSinBuenasTardes = mensajeBase.replace(/^buenas tardes,?\s*/i, "");
                contenido = `Buenas tardes ${primerNombre}, ${mensajeSinBuenasTardes}`;
            } else {
                contenido = `Buenas tardes ${primerNombre}, ${mensajeBase}`;
            }
        }

        const resourceName = encodeURIComponent('Soporte Sistemas');
        const docUrl = `${ERP_URL}/api/resource/${resourceName}/${encodeURIComponent(ticketId)}`;
        const headers = {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        // LIMPIAR el campo mensaje_confirmacion para evitar duplicados viejos
        await client.put(docUrl, { mensaje_confirmacion: "" }, { headers });
        
        // Actualizar con el mensaje nuevo
        await client.put(docUrl, { mensaje_confirmacion: contenido }, { headers });

        // Agregar comentario al timeline
        await client.post(`${ERP_URL}/api/method/frappe.desk.form.utils.add_comment`, {
            reference_doctype: 'Soporte Sistemas',
            reference_name: ticketId,
            content: `<p>${contenido}</p>`,
            comment_email: USER,
            comment_by: USER
        }, { headers });

        console.log(`✅ Comentario enviado a ${ticketId}: "${contenido.substring(0, 100)}..."`);

        return res.json({ success: true, mensajeEnviado: contenido, statusTarea: statusTarea });
    } catch (e) {
        console.error('❌ Error:', e.message);
        return res.status(500).json({ error: 'Error al procesar', detail: e.message });
    }
});

app.post('/api/set-credentials', (req, res) => {
    const { user, pass } = req.body || {};
    
    if (!user || !pass) {
        return res.status(400).json({ 
            error: 'Usuario y contraseña son requeridos',
            example: { user: 'tu_email@empresa.com', pass: 'tu_contraseña' }
        });
    }

    const oldUser = USER;
    USER = user;
    PASS = pass;
    loggedIn = false;

    console.log(`\n🔄 Credenciales actualizadas`);
    console.log(`   Usuario anterior: ${oldUser}`);
    console.log(`   Usuario nuevo: ${USER}`);

    res.json({ 
        success: true, 
        message: 'Credenciales actualizadas',
        user: USER 
    });
});

// ============================================
// VERIFICACIÓN AUTOMÁTICA CADA 10 SEGUNDOS
// ============================================

let ultimosTickets = [];

async function verificarTicketsNuevos() {
    try {
        if (!loggedIn || !client) {
            await login();
        }
        
        const resourceName = encodeURIComponent('Soporte Sistemas');
        const response = await frappeGet(`${ERP_URL}/api/resource/${resourceName}`, {
            params: {
                fields: JSON.stringify(['*']),
                limit_page_length: 500,
                order_by: 'modified desc'
            },
            timeout: 30000
        });
        
        const ticketsActuales = response?.data?.data || [];
        
        if (ultimosTickets.length === 0) {
            ultimosTickets = ticketsActuales;
            return;
        }
        
        const idsAnteriores = new Set(ultimosTickets.map(t => t.name));
        const ticketsNuevos = ticketsActuales.filter(t => !idsAnteriores.has(t.name));
        
        if (ticketsNuevos.length > 0) {
            console.log(`🆕 ${ticketsNuevos.length} ticket(s) NUEVO(S) detectado(s)`);
            ticketsNuevos.forEach(t => io.emit('nuevo-ticket', t));
        }

        // Detectar cambios en tickets existentes (confirmación, estado)
        const ticketsPrevios = new Map(ultimosTickets.map(t => [t.name, t]));
        ticketsActuales.forEach(t => {
            const prev = ticketsPrevios.get(t.name);
            if (!prev) return;
            if (prev.estado !== t.estado || prev.confirmacion_usuario !== t.confirmacion_usuario) {
                if (!ticketsNuevos.includes(t)) {
                    console.log(`🔄 Ticket modificado: ${t.name}`);
                    io.emit('ticket-actualizado', t);
                }
            }
        });
        
        ultimosTickets = ticketsActuales;
        
    } catch (error) {
        console.error('Error verificando tickets:', error.message);
    }
}

// ============================================
// NUEVO ENDPOINT: COMENTARIOS DEL CREADOR
// ============================================
let ultimosComentariosCreadorCache = new Set();

app.get('/api/comentarios-creador', async (req, res) => {
    try {
        if (!loggedIn || !client) {
            await login();
        }

        const resourceName = encodeURIComponent('Soporte Sistemas');
        
        // Obtener tickets con comentarios
        const response = await frappeGet(`${ERP_URL}/api/resource/${resourceName}`, {
            params: {
                fields: JSON.stringify(['name', 'asunto', 'owner', 'modified', '_comments']),
                limit_page_length: 500
            },
            timeout: 30000
        });

        const tickets = response?.data?.data || [];
        const comentariosDelCreador = [];
        
        // Solo buscar comentarios de los últimos 2 minutos
        const ahora = new Date();
        const hace2Minutos = new Date(ahora.getTime() - 2 * 60000);
        
        for (const ticket of tickets) {
            if (!ticket._comments) continue;
            
            const creadorTicket = ticket.owner || '';
            if (!creadorTicket) continue;
            
            let comentarios = [];
            try {
                comentarios = typeof ticket._comments === 'string' 
                    ? JSON.parse(ticket._comments) 
                    : ticket._comments;
            } catch(e) { continue; }
            
            for (const comentario of comentarios) {
                const fechaComentario = new Date(comentario.creation);
                if (fechaComentario < hace2Minutos) continue;
                
                const emailComentario = comentario.comment_email || '';
                
                // 🔥 CLAVE: Solo si el que comenta es el CREADOR del ticket
                if (emailComentario === creadorTicket) {
                    const idUnico = `${ticket.name}-${comentario.creation}`;
                    
                    if (!ultimosComentariosCreadorCache.has(idUnico)) {
                        ultimosComentariosCreadorCache.add(idUnico);
                        
                        comentariosDelCreador.push({
                            ticketId: ticket.name,
                            asunto: ticket.asunto || 'Sin asunto',
                            creador: creadorTicket,
                            comentario: comentario.content,
                            comentadoPor: comentario.comment_by || emailComentario,
                            fecha: comentario.creation
                        });
                        
                        console.log(`🔔 CREADOR COMENTÓ: ${ticket.name} - ${creadorTicket}`);
                    }
                }
            }
        }
        
        // Limpiar caché (máximo 200 items)
        if (ultimosComentariosCreadorCache.size > 200) {
            ultimosComentariosCreadorCache.clear();
        }
        
        res.json({ success: true, comentarios: comentariosDelCreador });
        
    } catch (e) {
        console.error('❌ Error en /api/comentarios-creador:', e.message);
        res.json({ success: false, comentarios: [], error: e.message });
    }
});

// ============================================
const PORT = process.env.PORT || 3101;

// ============================================
// FUNCIÓN PARA FORMATEAR MINUTOS A TIEMPO REAL LEGIBLE
// ============================================

function formatearTiempoDescarte(tiempoTotal) {
    if (!tiempoTotal) return 'N/A';
    
    if (typeof tiempoTotal === 'string') {
        if (tiempoTotal.includes('m') || tiempoTotal.includes('h') || tiempoTotal.includes('d') || tiempoTotal.includes('s')) {
            return tiempoTotal;
        }
    }
    
    let minutos = parseFloat(tiempoTotal);
    if (isNaN(minutos)) return String(tiempoTotal);
    
    // 🔥 CORRECCIÓN RADICAL:
    // Si el valor es mayor a 300 (5 horas), lo dividimos entre 60 repetidamente
    // hasta que tenga sentido (menos de 24 horas en minutos = 1440)
    let iteraciones = 0;
    while (minutos > 300 && iteraciones < 3) {
        const posibleMinutos = minutos / 60;
        // Si después de dividir tiene más sentido, aplicamos
        if (posibleMinutos < 1440) {  // menos de 24 horas
            console.log(`   🔧 CORRECCIÓN: ${minutos} → ${posibleMinutos} minutos (iteración ${iteraciones + 1})`);
            minutos = posibleMinutos;
        }
        iteraciones++;
    }
    
    // Ahora formatear los minutos correctamente
    const dias = Math.floor(minutos / (24 * 60));
    const horas = Math.floor((minutos % (24 * 60)) / 60);
    const minutosRestantes = Math.floor(minutos % 60);
    const segundos = Math.round((minutos - Math.floor(minutos)) * 60);
    
    const partes = [];
    if (dias > 0) partes.push(`${dias}d`);
    if (horas > 0) partes.push(`${horas}h`);
    if (minutosRestantes > 0) partes.push(`${minutosRestantes}m`);
    if (segundos > 0 && minutos < 60) partes.push(`${segundos}s`);
    
    if (partes.length === 0) return '0m';
    return partes.join(' ');
}

// NUEVO ENDPOINT: TIEMPO RESOLUCIÓN DESCARTE (BÚSQUEDA DUAL)
app.get('/api/tiempo-descarte/:ticketId', async (req, res) => {
    try {
        const { ticketId } = req.params;
        
        console.log(`\n🔍 Buscando descarte para ticket: ${ticketId}`);
        
        if (!loggedIn || !client) await login();

        const doctypeName = encodeURIComponent('Descarte Soporte');
        
        // MÉTODO 1: Buscar por id_soporte
        console.log(`   📌 Buscando en doctype "Descarte Soporte" por id_soporte`);
        const response1 = await frappeGet(`${ERP_URL}/api/resource/${doctypeName}`, {
            params: {
                filters: JSON.stringify([["id_soporte", "=", ticketId]]),
                fields: JSON.stringify(['name', 'tiempo_total']),
                limit_page_length: 5
            },
            timeout: 15000
        });
        
        let descartes = response1?.data?.data || [];
        console.log(`      → Resultados por id_soporte: ${descartes.length}`);
        
        // MÉTODO 2: Buscar por name que CONTENGA el ticketId
        if (descartes.length === 0) {
            console.log(`   📌 Buscando por name que contenga "${ticketId}"`);
            const response2 = await frappeGet(`${ERP_URL}/api/resource/${doctypeName}`, {
                params: {
                    filters: JSON.stringify([["name", "like", `%${ticketId}%`]]),
                    fields: JSON.stringify(['name', 'tiempo_total']),
                    limit_page_length: 5
                },
                timeout: 15000
            });
            descartes = response2?.data?.data || [];
            console.log(`      → Resultados por name: ${descartes.length}`);
        }
        
        // MÉTODO 3: Si aún no hay, buscar en todos y filtrar
        if (descartes.length === 0) {
            console.log(`   📌 Buscando en TODOS los descartes y filtrando`);
            const response3 = await frappeGet(`${ERP_URL}/api/resource/${doctypeName}`, {
                params: {
                    fields: JSON.stringify(['name', 'tiempo_total', 'id_soporte']),
                    limit_page_length: 100
                }
            });
            const todosDescartes = response3?.data?.data || [];
            console.log(`      → Total descartes en ERP: ${todosDescartes.length}`);
            
            if (todosDescartes.length > 0) {
                console.log(`      → Ejemplo de descarte:`, todosDescartes[0]);
            }
            
            descartes = todosDescartes.filter(d => 
                (d.id_soporte && d.id_soporte.includes(ticketId)) ||
                (d.name && d.name.includes(ticketId))
            );
            console.log(`      → Coincidencias encontradas: ${descartes.length}`);
        }
        
        if (descartes.length === 0) {
            console.log(`   ❌ No se encontró descarte para ${ticketId}`);
            return res.json({ success: true, tiempoFormateado: 'Sin descarte', minutos: null });
        }
        
        const descarte = descartes[0];
        const tiempoOriginal = descarte.tiempo_total || 'N/A';
        const tiempoFormateado = formatearTiempoDescarte(tiempoOriginal);
        const minutosValor = !isNaN(parseFloat(tiempoOriginal)) ? parseFloat(tiempoOriginal) : null;
        
        console.log(`   ✅ Éxito! Tiempo original: ${tiempoOriginal} → Formateado: ${tiempoFormateado} (ID Descarte: ${descarte.name})`);
        
        res.json({ success: true, tiempoFormateado, minutos: minutosValor, idDescarte: descarte.name });
        
    } catch (e) {
        console.error(`❌ Error en /api/tiempo-descarte:`, e.message);
        if (e.response?.status === 403) {
            console.error(`   → Error 403: Puede ser problema de autenticación o permisos`);
        }
        res.json({ success: false, tiempoFormateado: 'Error', minutos: null, error: e.message });
    }
});

// ============================================
// SOPORTE REMOTO - Issue doctype
// ============================================
async function fetchRemoto(from, to) {
    if (!loggedIn || !client) await login();
    const now = new Date();
    const year = now.getFullYear();
    
    // Rango por defecto: Mes actual si no se especifica
    const startDate = from || `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const endDate = to || `${year}-12-31`;

    console.log(`🔍 Fetching Soporte Remoto: ${startDate} to ${endDate} (using opening_date)`);

    const response = await frappeGet(`${ERP_URL}/api/resource/Issue`, {
        params: {
            fields: JSON.stringify(['name', 'subject', 'status', 'issue_type', 'creation', 'opening_date', 'description', '_user_tags', 'owner', 'modified_by']),
            filters: JSON.stringify([
                ['opening_date', '>=', startDate], 
                ['opening_date', '<=', endDate],
                ['issue_type', '=', 'Soporte Remoto']
            ]),
            limit_page_length: 2000,
            order_by: 'opening_date desc'
        },
        timeout: 15000
    });
    const issues = Array.isArray(response?.data?.data) ? response.data.data : [];
    const estados = {};
    const tipos = {};
    issues.forEach(issue => {
        const est = issue.status || 'Sin estado';
        estados[est] = (estados[est] || 0) + 1;
        const tipo = issue.issue_type || 'Sin tipo';
        tipos[tipo] = (tipos[tipo] || 0) + 1;
    });
    const result = { ok: true, total: issues.length, incidencias: issues, stats: { estados, tipos } };
    
    // Solo cacheamos si no se pidió un rango específico para evitar contaminar el cache global
    if (!from && !to) {
        cache.remoto = { data: result, ts: Date.now() };
    }
    
    return result;
}

app.get('/api/remoto/estadisticas', async (req, res) => {
    const { from, to } = req.query;

    // Si se especifican fechas, forzamos consulta al ERP ignorando caché
    if (from || to) {
        try {
            const result = await fetchRemoto(from, to);
            return res.json(result);
        } catch (e) {
            console.error('Error en /api/remoto/estadisticas (filtro fechas):', e.message);
            return res.json({ ok: false, error: e.message, total: 0, incidencias: [], stats: { estados: {}, tipos: {} } });
        }
    }

    if (cache.remoto.data) {
        res.json(cache.remoto.data);
        fetchRemoto().catch(e => console.error('Error refrescando remoto:', e.message));
        return;
    }
    try {
        const result = await fetchRemoto();
        res.json(result);
    } catch (e) {
        console.error('Error en /api/remoto/estadisticas:', e.message);
        if (e.code === 'ETIMEDOUT' || e.code === 'ECONNABORTED' || e.code === 'ECONNREFUSED' || e.response?.status === 401 || e.response?.status === 429) {
            loggedIn = false;
            client = null;
        }
        res.json({ ok: false, error: e.message, total: 0, incidencias: [], stats: { estados: {}, tipos: {} } });
    }
});

// NUEVO: Endpoint dedicado solo para Estadística Personal (Histórico 2026 - SIN LÍMITE REAL)
app.get('/api/remoto/estadistica-personal', async (req, res) => {
    try {
        if (!loggedIn || !client) await login();
        
        const now = new Date();
        const startDate = '2026-01-01';
        const endDate = now.toISOString().split('T')[0];

        console.log(`📊 Iniciando carga masiva de Histórico Personal: ${startDate} hasta hoy...`);

        const allIssues = [];
        let limit = 1000;
        let offset = 0;
        let hasMore = true;

        while (hasMore) {
            console.log(`   → Cargando lote offset ${offset}...`);
            const response = await frappeGet(`${ERP_URL}/api/resource/Issue`, {
                params: {
                    fields: JSON.stringify(['name', 'subject', 'status', 'issue_type', 'creation', 'opening_date', 'description', '_user_tags', 'owner', 'modified_by', '_assign']),
                    filters: JSON.stringify([
                        ['creation', '>=', startDate + ' 00:00:00'], 
                        ['creation', '<=', endDate + ' 23:59:59'],
                        ['issue_type', '=', 'Soporte Remoto'],
                        ['status', '!=', 'Canceled']
                    ]),
                    limit_start: offset,
                    limit_page_length: limit,
                    order_by: 'creation desc'
                },
                timeout: 30000
            });

            const issuesChunk = Array.isArray(response?.data?.data) ? response.data.data : [];
            allIssues.push(...issuesChunk);

            if (issuesChunk.length < limit) {
                hasMore = false;
            } else {
                offset += limit;
            }
            
            // Pausa mínima para no saturar
            if (hasMore) await new Promise(r => setTimeout(r, 100));
        }

        console.log(`✅ Carga masiva completada: ${allIssues.length} tickets totales.`);
        res.json({ ok: true, total: allIssues.length, incidencias: allIssues });
    } catch (e) {
        console.error('Error en /api/remoto/estadistica-personal (Carga Masiva):', e.message);
        res.json({ ok: false, error: e.message, incidencias: [] });
    }
});

// ============================================
// IA CLASIFICADORA - Groq API
// ============================================
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

app.get('/api/groq-status', (req, res) => {
    res.json({ configured: !!GROQ_API_KEY, hasKey: GROQ_API_KEY.length > 0 });
});

app.post('/api/clasificar', async (req, res) => {
    try {
        if (!GROQ_API_KEY) {
            return res.json({ ok: false, error: 'GROQ_API_KEY no configurada' });
        }

        let incidencias = req.body?.incidencias || [];
        if (!incidencias.length || !Array.isArray(incidencias)) {
            return res.json({ ok: false, error: 'Enviar incidencias (array) en el body' });
        }

        // Normalizar cada incidencia para que tenga los campos necesarios
        incidencias = incidencias.map(t => ({
            name: t.name,
            asunto: t.asunto || t.subject || '',
            estado: t.estado || t.status || '',
            tipo_de_problema: t.tipo_de_problema || t.issue_type || '',
            departamento: t.departamento || '',
            creation: t.creation
        }));
        if (incidencias.length === 0) {
            return res.json({ ok: true, total_grupos: 0, clasificaciones: {}, conteo: {}, incidencias: [] });
        }

        // Agrupar por tipo + palabras clave del asunto
        const stopWords = new Set(['DE', 'LA', 'EL', 'LOS', 'LAS', 'EN', 'A', 'CON', 'POR', 'NO', 'AL', 'DEL', 'UN', 'UNA', 'SE', 'ES', 'Y', 'O', 'QUE', 'SU']);
        function normalizar(texto) {
            return (texto || '').toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        }
        function extraerClave(asunto, tipo) {
            const palabras = normalizar(asunto).split(' ').filter(w => w && !stopWords.has(w)).slice(0, 5);
            const tipoNorm = normalizar(tipo).slice(0, 20);
            return `${tipoNorm}|${palabras.join('_')}`;
        }

        const groups = {};
        incidencias.forEach(inc => {
            const key = extraerClave(inc.asunto || '', inc.tipo_de_problema || '');
            if (!groups[key]) groups[key] = [];
            groups[key].push(inc);
        });

        // Preparar resumen para Groq
        const claves = Object.keys(groups);
        const resumen = {};
        claves.forEach(clave => {
            const incs = groups[clave];
            const estados = incs.map(i => i.estado || '');
            resumen[clave] = {
                tipo: incs[0].tipo_de_problema || '',
                asuntos_ejemplo: [...new Set(incs.slice(0, 5).map(i => (i.asunto || '').slice(0, 80)))],
                total: incs.length,
                resueltos: estados.filter(e => e.includes('Resuelto')).length,
                revisando: estados.filter(e => e.includes('Revisando')).length,
                pendientes: estados.filter(e => e.includes('Pendiente')).length
            };
        });

        // Llamar a Groq API
        const prompt = `Eres un analista experto en soporte técnico empresarial.
Analiza los siguientes grupos de incidencias del sistema ERP y clasifica cada grupo con EXACTAMENTE UNA de estas 3 etiquetas:
- "ESCALA"    → Muchos casos del mismo tipo que SIGUEN OCURRIENDO o aún sin resolver.
- "ESCALO"    → Hubo muchos casos similares pero YA FUERON RESUELTOS masivamente.
- "NO ESCALA" → Casos AISLADOS o poco frecuentes (menos de 3-4 casos similares).

Grupos a clasificar (JSON):
${JSON.stringify(resumen, null, 2)}

Responde ÚNICAMENTE con un JSON válido con este formato exacto (sin texto adicional):
{"clasificaciones": {"<clave_grupo>": "<ESCALA|ESCALO|NO ESCALA>"}}`;

        const groqResponse = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            max_tokens: 8192
        }, {
            headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
            timeout: 60000
        });

        const texto = groqResponse.data?.choices?.[0]?.message?.content || '';
        const jsonMatch = texto.match(/\{[\s\S]*\}/);
        const clasificacionesRaw = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
        const clasificacionesData = clasificacionesRaw.clasificaciones || {};

        // Armar clasificaciones detalladas
        const clasificaciones = {};
        claves.forEach(clave => {
            const etiqueta = (clasificacionesData[clave] || 'NO ESCALA').toUpperCase();
            clasificaciones[clave] = {
                etiqueta: ['ESCALA', 'ESCALO', 'NO ESCALA'].includes(etiqueta) ? etiqueta : 'NO ESCALA',
                total: groups[clave].length,
                tipo: groups[clave][0].tipo_de_problema || '',
                incidencias: groups[clave].map(i => i.name),
                asuntos: [...new Set(groups[clave].slice(0, 5).map(i => (i.asunto || '').slice(0, 80)))]
            };
        });

        // Conteo
        const conteo = { ESCALA: { grupos: 0, incidencias: 0 }, ESCALO: { grupos: 0, incidencias: 0 }, 'NO ESCALA': { grupos: 0, incidencias: 0 } };
        Object.values(clasificaciones).forEach(info => {
            const etq = info.etiqueta;
            if (conteo[etq]) {
                conteo[etq].grupos++;
                conteo[etq].incidencias += info.total;
            }
        });

        res.json({
            ok: true,
            total_grupos: claves.length,
            clasificaciones,
            conteo,
            incidencias: incidencias.slice(0, 100)
        });

    } catch (e) {
        console.error('Error en /api/clasificar:', e.message);
        res.json({ ok: false, error: e.message });
    }
});

app.post('/api/simular', async (req, res) => {
    try {
        if (!GROQ_API_KEY) {
            return res.json({ ok: false, error: 'GROQ_API_KEY no configurada' });
        }

        let incidencias = req.body?.incidencias || [];
        if (!incidencias.length || !Array.isArray(incidencias)) {
            return res.json({ ok: false, error: 'Enviar incidencias (array) en el body' });
        }

        incidencias = incidencias.map(t => ({
            name: t.name,
            asunto: t.asunto || t.subject || '',
            estado: t.estado || t.status || '',
            tipo_de_problema: t.tipo_de_problema || t.issue_type || '',
            departamento: t.departamento || '',
            creation: t.creation
        }));
        if (incidencias.length === 0) {
            return res.json({ ok: true, total_grupos: 0, clasificaciones: {}, conteo: {}, incidencias: [] });
        }

        const stopWords = new Set(['DE', 'LA', 'EL', 'LOS', 'LAS', 'EN', 'A', 'CON', 'POR', 'NO', 'AL', 'DEL', 'UN', 'UNA', 'SE', 'ES', 'Y', 'O', 'QUE', 'SU']);
        function normalizar(texto) {
            return (texto || '').toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        }
        function extraerClave(asunto, tipo) {
            const palabras = normalizar(asunto).split(' ').filter(w => w && !stopWords.has(w)).slice(0, 5);
            const tipoNorm = normalizar(tipo).slice(0, 20);
            return `${tipoNorm}|${palabras.join('_')}`;
        }

        const groups = {};
        incidencias.forEach(inc => {
            const key = extraerClave(inc.asunto || '', inc.tipo_de_problema || '');
            if (!groups[key]) groups[key] = [];
            groups[key].push(inc);
        });

        const claves = Object.keys(groups);
        const resumen = {};
        claves.forEach(clave => {
            const incs = groups[clave];
            const estados = incs.map(i => i.estado || '');
            resumen[clave] = {
                tipo: incs[0].tipo_de_problema || '',
                asuntos_ejemplo: [...new Set(incs.slice(0, 5).map(i => (i.asunto || '').slice(0, 80)))],
                total: incs.length,
                resueltos: estados.filter(e => e.includes('Resuelto')).length,
                revisando: estados.filter(e => e.includes('Revisando')).length,
                pendientes: estados.filter(e => e.includes('Pendiente')).length
            };
        });

        const prompt = `Eres un analista experto en soporte técnico empresarial.
Analiza los siguientes grupos de incidencias del sistema ERP y para cada grupo:
1. Clasifícalo con EXACTAMENTE UNA de estas 3 etiquetas:
   - "ESCALA"    → Muchos casos del mismo tipo que SIGUEN OCURRIENDO o aún sin resolver.
   - "ESCALO"    → Hubo muchos casos similares pero YA FUERON RESUELTOS masivamente.
   - "NO ESCALA" → Casos AISLADOS o poco frecuentes (menos de 3-4 casos similares).
2. Da un MOTIVO breve (1 frase) explicando por qué asignaste esa etiqueta.

Grupos a clasificar (JSON):
${JSON.stringify(resumen, null, 2)}

Responde ÚNICAMENTE con un JSON válido con este formato exacto (sin texto adicional):
{"clasificaciones": {"<clave_grupo>": {"etiqueta": "<ESCALA|ESCALO|NO ESCALA>", "motivo": "<motivo breve>"}}}`;

        const groqResponse = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            max_tokens: 8192
        }, {
            headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
            timeout: 60000
        });

        const texto = groqResponse.data?.choices?.[0]?.message?.content || '';
        const jsonMatch = texto.match(/\{[\s\S]*\}/);
        const clasificacionesRaw = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
        const clasificacionesData = clasificacionesRaw.clasificaciones || {};

        const clasificaciones = {};
        claves.forEach(clave => {
            const raw = clasificacionesData[clave] || {};
            const etiqueta = (raw.etiqueta || 'NO ESCALA').toUpperCase();
            clasificaciones[clave] = {
                etiqueta: ['ESCALA', 'ESCALO', 'NO ESCALA'].includes(etiqueta) ? etiqueta : 'NO ESCALA',
                motivo: raw.motivo || 'Análisis basado en frecuencia y estado de las incidencias similares.',
                total: groups[clave].length,
                tipo: groups[clave][0].tipo_de_problema || '',
                incidencias: groups[clave].map(i => i.name),
                asuntos: [...new Set(groups[clave].slice(0, 5).map(i => (i.asunto || '').slice(0, 80)))]
            };
        });

        const conteo = { ESCALA: { grupos: 0, incidencias: 0 }, ESCALO: { grupos: 0, incidencias: 0 }, 'NO ESCALA': { grupos: 0, incidencias: 0 } };
        Object.values(clasificaciones).forEach(info => {
            const etq = info.etiqueta;
            if (conteo[etq]) {
                conteo[etq].grupos++;
                conteo[etq].incidencias += info.total;
            }
        });

        res.json({ ok: true, total_grupos: claves.length, clasificaciones, conteo, incidencias: incidencias.slice(0, 100) });

    } catch (e) {
        console.error('Error en /api/simular:', e.message);
        res.json({ ok: false, error: e.message });
    }
});

app.post('/api/clasificar/aplicar', async (req, res) => {
    try {
        const { incidencias, etiqueta } = req.body || {};
        if (!incidencias?.length || !etiqueta) {
            return res.json({ ok: false, error: 'Faltan incidencias o etiqueta' });
        }
        if (!loggedIn || !client) await login();

        let aplicadas = 0;
        for (const inc of incidencias) {
            try {
                await client.post(`${ERP_URL}/api/method/frappe.desk.doctype.tag.tag.add_tag`, {
                    tag: etiqueta,
                    dt: 'Soporte Sistemas',
                    dn: inc
                }, {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                });
                aplicadas++;
            } catch (tagError) {
                console.warn(`Error etiquetando ${inc}: ${tagError.message}`);
            }
        }

        res.json({ ok: true, aplicadas });
    } catch (e) {
        res.json({ ok: false, error: e.message });
    }
});

app.post('/api/clasificar/aplicar-todas', async (req, res) => {
    try {
        const { grupos } = req.body || [];
        if (!grupos?.length) return res.json({ ok: false, error: 'No hay grupos' });

        if (!loggedIn || !client) await login();

        let totalAplicadas = 0;
        for (const g of grupos) {
            for (const inc of g.incidencias || []) {
                try {
                    await client.post(`${ERP_URL}/api/method/frappe.desk.doctype.tag.tag.add_tag`, {
                        tag: g.etiqueta,
                        dt: 'Soporte Sistemas',
                        dn: inc
                    }, {
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                    });
                    totalAplicadas++;
                } catch (e) {
                    // continue
                }
            }
        }

        res.json({ ok: true, total_aplicadas: totalAplicadas });
    } catch (e) {
        res.json({ ok: false, error: e.message });
    }
});

server.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
    console.log(`WebSocket activo para tiempo real`);
});
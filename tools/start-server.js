// Script para iniciar el servidor con mejor logging
const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Iniciando servidor Node.js...');

const server = spawn('node', ['server.js'], {
    cwd: __dirname,
    stdio: 'inherit',
    detached: true
});

server.on('error', (err) => {
    console.error('❌ Error iniciando servidor:', err);
    process.exit(1);
});

server.on('close', (code) => {
    console.log(`📋 Servidor cerrado con código: ${code}`);
});

console.log(`📌 PID del servidor: ${server.pid}`);

// Permite que el proceso del servidor continúe sin bloquear
server.unref();

setTimeout(() => {
    console.log('✅ Servidor iniciado correctamente. Prueba accediendo a http://localhost:3101');
    process.exit(0);
}, 2000);

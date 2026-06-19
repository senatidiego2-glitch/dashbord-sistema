#!/usr/bin/env node
/**
 * Script de diagnóstico para verificar conexión al ERP
 * Uso: node test-erp-connection.js
 */

const axios = require('axios');
const https = require('https');
const http = require('http');

const ERP_URL = 'https://recursos-humanos-erp.shalom.com.pe';
const USER = 'cristhianj@overskull.pe';
const PASS = '75096346';

console.log('\n========================================');
console.log('🔍 DIAGNÓSTICO DE CONEXIÓN AL ERP');
console.log('========================================\n');

console.log(`📌 Configuración:`);
console.log(`   URL ERP: ${ERP_URL}`);
console.log(`   Usuario: ${USER}`);
console.log(`   Contraseña: ${PASS.substring(0, 2)}${'*'.repeat(PASS.length - 2)}`);
console.log();

async function testConnection() {
    try {
        console.log('1️⃣  Creando cliente HTTP sin agentes personalizados...');
        
        const client = axios.create({
            withCredentials: true,
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json, text/plain, */*',
                'Origin': ERP_URL,
                'Referer': `${ERP_URL}/app/login`,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 30000,
            validateStatus: function(status) {
                return status < 500;
            },
            httpsAgent: new https.Agent({
                rejectUnauthorized: false
            }),
            httpAgent: new http.Agent()
        });
        
        console.log('   ✅ Cliente creado');
        console.log();

        console.log('2️⃣  Intentando login...');
        
        const params = new URLSearchParams();
        params.append('usr', USER);
        params.append('pwd', PASS);
        
        const response = await client.post(`${ERP_URL}/api/method/login`, params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        console.log(`   Status: ${response.status}`);
        console.log(`   Respuesta:`, JSON.stringify(response.data).substring(0, 250));
        
        if (response.status === 200) {
            console.log();
            
            if (response.data.message || response.data.home_page) {
                console.log(`   ✅ Login exitoso`);
                
                console.log();
                console.log('3️⃣  Obteniendo tickets...');
                
                const ticketsResponse = await client.get(`${ERP_URL}/api/resource/Soporte Sistemas`, {
                    params: {
                        fields: JSON.stringify(['*']),
                        limit_page_length: 10,
                        order_by: 'creation desc'
                    }
                });
                
                console.log(`   Status: ${ticketsResponse.status}`);
                const ticketCount = Array.isArray(ticketsResponse.data.data) 
                    ? ticketsResponse.data.data.length 
                    : 0;
                console.log(`   ✅ ${ticketCount} tickets obtenidos`);
                
                if (ticketCount > 0) {
                    console.log(`   Primer ticket: ${ticketsResponse.data.data[0].name}`);
                }
                
                console.log();
                console.log('================================');
                console.log('✅ ¡CONEXIÓN EXITOSA!');
                console.log('================================');
                console.log();
                console.log('📋 El dashboard debería funcionar correctamente.');
                console.log('   Inicia el servidor con: node server.js');
                
            } else if (response.data.exc) {
                throw new Error(`Error del ERP: ${response.data.exc}`);
            } else {
                throw new Error(`Respuesta inesperada del servidor`);
            }
        } else {
            throw new Error(`Status HTTP ${response.status}`);
        }

    } catch (error) {
        console.error();
        console.error('================================');
        console.error('❌ ERROR DE CONEXIÓN');
        console.error('================================');
        console.error();
        
        if (error.code) {
            console.error(`Código: ${error.code}`);
        }
        if (error.response?.status) {
            console.error(`Status: ${error.response.status}`);
        }
        console.error(`Mensaje: ${error.message}`);
        
        if (error.response?.data) {
            const data = error.response.data;
            if (typeof data === 'object') {
                console.error(`Detalles:`, JSON.stringify(data).substring(0, 200));
            } else {
                console.error(`Detalles:`, String(data).substring(0, 200));
            }
        }
        
        console.error();
        console.error('🔧 SOLUCIONES:');
        console.error('   1. Verifica credenciales: diegof@overskull.pe');
        console.error('   2. Verifica que el ERP esté en línea');
        console.error('   3. Verifica tu conexión a internet');
        console.error('   4. Si persiste, contacta al administrador del ERP');
        
        process.exit(1);
    }
}

testConnection();

const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = process.env.OPENAI_API_KEY;

const voces = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

function generarAudio(texto, nombreArchivo, voz = 'nova') {
    return new Promise((resolve, reject) => {
        if (!API_KEY) {
            console.error('❌ Define OPENAI_API_KEY como variable de entorno');
            process.exit(1);
        }
        if (!voces.includes(voz)) {
            console.error(`❌ Voz no válida. Usa: ${voces.join(', ')}`);
            process.exit(1);
        }

        const data = JSON.stringify({
            model: 'tts-1',
            input: texto,
            voice: voz,
            response_format: 'mp3'
        });

        const options = {
            hostname: 'api.openai.com',
            path: '/v1/audio/speech',
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };

        const req = https.request(options, (res) => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => {
                if (res.statusCode !== 200) {
                    console.error(`❌ Error ${res.statusCode}: ${Buffer.concat(chunks).toString()}`);
                    reject(new Error(`HTTP ${res.statusCode}`));
                    return;
                }
                const dir = path.join(__dirname, '..', 'sonidos');
                if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
                const filePath = path.join(dir, nombreArchivo.endsWith('.mp3') ? nombreArchivo : nombreArchivo + '.mp3');
                fs.writeFileSync(filePath, Buffer.concat(chunks));
                console.log(`✅ Audio generado: ${filePath}`);
                resolve(filePath);
            });
        });

        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

// --- CLI ---
const args = process.argv.slice(2);
const uso = `
Uso:
  OPENAI_API_KEY=sk-... node scripts/generar-audio.js <texto> <nombre-archivo> [voz]

Ejemplos:
  OPENAI_API_KEY=sk-... node scripts/generar-audio.js "Nueva incidencia registrada" alerta_nueva
  OPENAI_API_KEY=sk-... node scripts/generar-audio.js "El usuario no está de acuerdo" alerta_no_confirma onyx
  OPENAI_API_KEY=sk-... node scripts/generar-audio.js "Nuevo comentario en el ticket" alerta_comentario alloy

Voces disponibles: ${voces.join(', ')}
`;

if (args.length < 2) {
    console.log(uso);
    process.exit(0);
}

const texto = args[0];
const nombre = args[1];
const voz = args[2] || 'nova';

generarAudio(texto, nombre, voz).catch(console.error);

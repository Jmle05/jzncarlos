// Auto-Cleaner autónomo que corre en Node.js y purga los bots en tiempo real
'use strict';

const https = require('https');

const DB_BASE = 'https://device-streaming-2f9e68b6-default-rtdb.firebaseio.com/informacion_jorel_s_a_workers_dev_s2x0';
const SCAN_INTERVAL_MS = 3000;
const BATCH_SIZE = 500;

// Detecta claves inyectadas por bot: formato M_timestamp_rand o exceso de segmentos
const isBotKey = (key) =>
  key.split('_').length >= 3 || /^M_\d{10,}/.test(key);

// Realiza una petición HTTPS y devuelve una Promise que resuelve con el body
const httpsRequest = (url, options = {}, body = null) =>
  new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      res.on('data', () => {});  // descartar datos de respuesta
      res.on('end', resolve);
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });

// Obtiene todas las claves de la base de datos (shallow)
const fetchKeys = () =>
  new Promise((resolve, reject) => {
    https.get(`${DB_BASE}.json?shallow=true`, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(Object.keys(JSON.parse(data) || {}));
        } catch {
          resolve([]);
        }
      });
    }).on('error', reject);
  });

// Elimina un lote de claves via PATCH
const deleteBatch = (keys) => {
  const payload = JSON.stringify(
    Object.fromEntries(keys.map((k) => [k, null]))
  );
  return httpsRequest(
    `${DB_BASE}.json`,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' } },
    payload
  ).catch(() => {});  // ignorar errores de red por lote
};

// Ciclo principal de limpieza
const cleanCycle = async () => {
  try {
    const keys = await fetchKeys();
    const botKeys = keys.filter(isBotKey);

    if (botKeys.length === 0) return;

    // Eliminar en lotes para no saturar Firebase
    for (let i = 0; i < botKeys.length; i += BATCH_SIZE) {
      await deleteBatch(botKeys.slice(i, i + BATCH_SIZE));
    }

    console.log(`[${new Date().toLocaleTimeString()}] 🔥 ${botKeys.length} bots eliminados al instante.`);
  } catch (err) {
    console.error('Error en ciclo:', err.message);
  }
};

console.log('🛡️ Auto-Cleaner iniciado. Protegiendo en tiempo real...');
cleanCycle();
setInterval(cleanCycle, SCAN_INTERVAL_MS);

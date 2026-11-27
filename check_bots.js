'use strict';

const https = require('https');

const DB_ROOT = 'https://device-streaming-2f9e68b6-default-rtdb.firebaseio.com';
const PATH    = 'mercaolinebenficios_z13_web_core_windows_net';
const SAMPLE  = 3;

https.get(`${DB_ROOT}/${PATH}.json`, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const db   = JSON.parse(data);
      const keys = Object.keys(db);
      console.log('Total entries:', keys.length);
      keys.slice(0, SAMPLE).forEach((k) => console.log(k, db[k]));
    } catch (e) {
      console.error('Error parsing JSON:', e.message);
    }
  });
}).on('error', (err) => console.error(err));

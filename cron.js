// cron.js - Called every 30 minutes to expire pending bookings and clean cart reservations.
// Uses Node.js built-in http so no curl/wget dependency is needed in the container.
'use strict';
const http = require('http');
const secret = process.env.CRON_SECRET || '';
const req = http.request(
  {
    hostname: 'localhost',
    port: 3000,
    path: '/api/cron/cleanup',
    method: 'POST',
    headers: { Authorization: 'Bearer ' + secret },
  },
  (res) => { res.resume(); }
);
req.on('error', () => {});
req.end();

// cron.js - Called every 30 minutes to run cleanup + email processing.
// Uses Node.js built-in http so no curl/wget dependency is needed in the container.
'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const http = require('http');
const secret = process.env.CRON_SECRET || '';

function postCron(path) {
  const req = http.request(
    {
      hostname: 'localhost',
      port: 3000,
      path,
      method: 'POST',
      headers: { Authorization: 'Bearer ' + secret },
    },
    (res) => { res.resume(); }
  );
  req.on('error', () => {});
  req.end();
}

postCron('/api/cron/cleanup');
postCron('/api/cron/emails');

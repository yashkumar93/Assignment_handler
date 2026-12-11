import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker, { StudentRoom } from './chat.js';

export function localApi(env) {
  let room;
  const usage = new Map();
  const bindings = {
    ...env,
    ROOM: { idFromName: name => name, get() {
      if (!room) {
        mkdirSync('.wrangler/local', { recursive: true });
        const db = new DatabaseSync('.wrangler/local/student-room.sqlite');
        room = new StudentRoom({ storage: { sql: { exec(query, ...args) { return db.prepare(query).all(...args); } } } });
      }
      return room;
    } },
    CHAT_LIMIT: { limit({ key }) {
      let bucket = usage.get(key);
      if (!bucket || bucket.until <= Date.now()) { bucket = { count: 0, until: Date.now() + 60000 }; usage.set(key, bucket); }
      return { success: ++bucket.count <= 8 };
    } },
    LOCAL_AI_ERROR: (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_API_TOKEN) && 'Local AI needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env. Restart the dev server after setting them.',
    AI: { async run(model, input) {
      const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID) + '/ai/run/' + model, {
        method: 'POST', headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw Object.assign(new Error(), { localMessage: 'Cloudflare returned HTTP ' + response.status + '. Check the account ID, Workers AI token permission, and usage limits.' });
      return (await response.json()).result;
    } },
  };
  return async (req, res, next) => {
    if (!['/api/chat','/api/room'].includes(req.url)) return next();
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 8192) { res.writeHead(413).end(); return; }
        chunks.push(chunk);
      }
      const response = await worker.fetch(new Request('http://localhost' + req.url, {
        method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      }), bindings);
      res.writeHead(response.status, Object.fromEntries(response.headers)).end(await response.text());
    } catch (error) { next(error); }
  };
}

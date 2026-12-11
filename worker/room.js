export class StudentRoom {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, author_id TEXT NOT NULL, username TEXT NOT NULL, body TEXT NOT NULL,
      created_at TEXT NOT NULL, request_id TEXT NOT NULL, pinned INTEGER DEFAULT 0,
      UNIQUE(author_id, request_id))`);
  }

  async fetch(request) {
    const { action, student, body, requestId, id, pinned } = await request.json();
    if (action === 'read') {
      const rows = [...this.sql.exec(`SELECT id,author_id,username,body,created_at,pinned FROM messages
        WHERE pinned=1 OR id IN (SELECT id FROM messages ORDER BY id DESC LIMIT 100) ORDER BY id`)];
      return Response.json(rows);
    }
    if (action === 'send' && typeof body === 'string' && body.trim() && body.length <= 1000 && /^[\w-]{36}$/.test(requestId)) {
      this.sql.exec('INSERT INTO messages(author_id,username,body,created_at,request_id) VALUES(?,?,?,?,?) ON CONFLICT(author_id,request_id) DO NOTHING',
        String(student.id), student.username, body.trim(), new Date().toISOString(), requestId);
    } else if (action === 'pin' && Number.isSafeInteger(id) && typeof pinned === 'boolean') {
      this.sql.exec('UPDATE messages SET pinned=? WHERE id=?', Number(pinned), id);
    } else return Response.json({ message: 'Invalid room action.' }, { status: 400 });
    return Response.json({ ok: true });
  }
}

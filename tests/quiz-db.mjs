import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync } from 'node:fs';

export const admin = 'a'.repeat(64),
  student = 'b'.repeat(64),
  other = 'c'.repeat(64),
  second = 'd'.repeat(64);
export const sample = {
  title: 'Frontend foundations',
  published: true,
  minutes: 25,
  violation_limit: 6,
  penalty: 0.5,
  opens: new Date(Date.now() - 60000),
  closes: new Date(Date.now() + 3600000),
  questions: [
    {
      kind: 'single',
      prompt: 'Which element represents the main content of a page?',
      options: ['<article>', '<main>', '<aside>', '<section>'],
      solution: [1],
    },
    {
      kind: 'multiple',
      prompt: 'Which are CSS layout systems?',
      options: ['Grid', 'Flexbox', 'Canvas'],
      solution: [0, 1],
    },
    {
      kind: 'boolean',
      prompt: 'A label can be associated with an input using the for attribute.',
      solution: [0],
    },
    { kind: 'numeric', prompt: 'How many bits make up one byte?', solution: 8 },
  ].map((q) => ({ ...q, marks: 2, topic: 'Web', difficulty: 'Easy' })),
};

export async function setup() {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(
    'create role anon; create role authenticated; create role service_role; create schema extensions; create publication supabase_realtime;',
  );
  for (const file of [
    'supabase-schema.sql',
    'supabase-login.sql',
    'supabase-quiz.sql',
    'supabase-quiz.sql',
  ]) {
    try {
      await db.exec(readFileSync(file, 'utf8'));
    } catch (e) {
      console.error(file, e.message, e.position, e.where);
      throw new Error('Migration failed');
    }
  }
  await db.exec(`
    insert into public.students(account_code,username,roll_number) values
      ('t','Instructor','T1'),('s','Maya Shah','NIAT-042'),('o','Arun Kumar','NIAT-011');
    insert into private.class_link_instructor(student_id) values(1);
    insert into private.student_credentials(student_id,password_hash)
      values (2,extensions.crypt('example',extensions.gen_salt('bf',4)));
    insert into private.student_sessions(student_id,token_hash,expires_at)
    select id,encode(extensions.digest(repeat(ch,64),'sha256'),'hex'),now()+interval '30 minutes'
    from (values(1,'a'),(2,'b'),(3,'c'),(2,'d')) accounts(id,ch);
  `);
  async function rpc(name, token, data) {
    if (!/^[a-z_]+$/.test(name)) throw new Error('Unknown function');
    const args = data === undefined ? [token] : [token, JSON.stringify(data)];
    const sql = 'select public.' + name + '($1' + (args.length > 1 ? ',$2::jsonb' : '') + ') as result';
    return db.transaction(async (tx) => {
      await tx.exec('set local role anon');
      return (await tx.query(sql, args)).rows[0].result;
    });
  }
  async function login(username, password) {
    return db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query('select public.login_student($1,$2) as result', [username, password])).rows[0].result;
    });
  }
  return { db, rpc, login };
}

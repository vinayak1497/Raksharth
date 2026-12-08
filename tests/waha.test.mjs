import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { database, owner, command, workspace } from './database.mjs';

test('WAHA intake keeps one owner-scoped enquiry for each external message', async t => {
  const db = await database();
  t.after(() => db.close());
  const business = await owner(db);
  await command(db, 'onboard', { name: 'WAHA QA' });
  await db.exec('reset role');
  const input = [business, 'message-' + randomUUID(), '919000000000@c.us', 'Can you make 12 boxes?'];
  assert.equal((await db.query('select public.rk_ingest_whatsapp($1,$2,$3,$4) as inserted', input)).rows[0].inserted, true);
  assert.equal((await db.query('select public.rk_ingest_whatsapp($1,$2,$3,$4) as inserted', input)).rows[0].inserted, false);
  await owner(db, business);
  const data = await workspace(db);
  assert.equal(data.events.filter(e => e.kind === 'message' && e.detail.source === 'WAHA').length, 1);
  await owner(db);
  assert.equal((await db.query('select * from public.rk_whatsapp_messages')).rows.length, 0);
});

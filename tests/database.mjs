import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
export async function database() {
  const db = new PGlite();
  await db.exec(
    "create schema auth; create role anon; create role authenticated; create role service_role; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated;",
  );
  // Embedded PostgreSQL supplies the storage catalogue shape. Hosted tests exercise actual uploads.
  await db.exec(
    "create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;",
  );
  for (const f of (await readdir("supabase/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(await readFile("supabase/migrations/" + f, "utf8"));
  return db;
}
export async function owner(db, id = randomUUID()) {
  await db.exec("reset role");
  await db.query("insert into auth.users values ($1) on conflict do nothing", [
    id,
  ]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("set role authenticated");
  return id;
}
export async function command(db, action, data = {}, token = randomUUID()) {
  return (
    await db.query("select public.rk_save($1,$2,$3) as id", [
      action,
      JSON.stringify(data),
      token,
    ])
  ).rows[0].id;
}
export async function workspace(db) {
  return (await db.query("select public.rk_workspace() as w")).rows[0].w;
}

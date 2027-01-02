import { AsyncLocalStorage } from 'node:async_hooks';
import postgres, { type Sql, type TransactionSql } from 'postgres';

let pool: Sql | undefined;
const requestDatabase = new AsyncLocalStorage<{ client?: Sql }>();
export const hasDb = () => Boolean(process.env.DATABASE_URL);

export function withRequestDatabase<T>(handle: () => T): T {
  return requestDatabase.run({}, handle);
}

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Database is not configured');
  const request = requestDatabase.getStore();
  const connect = () => postgres(url, {
    max: Number(process.env.TEST_DB_SINGLE_CONNECTION==='true'?1:request?3:6),
    prepare: false, connect_timeout: 8, idle_timeout: 30,
  });
  // Worker sockets belong to the request that opened them.
  return request ? request.client ??= connect() : pool ??= connect();
}

export async function audit(tx: TransactionSql, actor: string | null, action: string, entity: string, id: string, detail = {}) {
  const safeDetail = JSON.parse(JSON.stringify(detail));
  await tx`INSERT INTO audit(actor,action,entity,entity_id,detail)
    VALUES (${actor},${action},${entity},${id},${tx.json(safeDetail)})`;
}

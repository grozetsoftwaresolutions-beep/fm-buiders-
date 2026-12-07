import postgres, { type Sql, type TransactionSql } from 'postgres';

let pool: Sql | undefined;
export const hasDb = () => Boolean(process.env.DATABASE_URL);

export function db() {
  if (!process.env.DATABASE_URL) throw new Error('Database is not configured');
  return pool ??= postgres(process.env.DATABASE_URL, {
    max: Number(process.env.TEST_DB_SINGLE_CONNECTION==='true'?1:6), prepare: false, connect_timeout: 8, idle_timeout: 30,
  });
}

export async function audit(tx: TransactionSql, actor: string | null, action: string, entity: string, id: string, detail = {}) {
  await tx`INSERT INTO audit(actor,action,entity,entity_id,detail)
    VALUES (${actor},${action},${entity},${id},${tx.json(detail)})`;
}

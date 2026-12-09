import { configureWasm, hash as hashPassword, verify as verifyPassword } from '@shtora/argon2w';
import wasm from '@shtora/argon2w/wasm';

let ready: Promise<void> | undefined;

function initialize() {
  return ready ??= Promise.resolve(wasm).then(configureWasm);
}

export async function hash(password: string) {
  await initialize();
  return hashPassword(password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 });
}

export async function verify(encoded: string, password: string) {
  await initialize();
  return verifyPassword(encoded, password);
}

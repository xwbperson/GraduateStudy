// Renderer code must not open SQLite directly. The main Electron process owns
// the workspace database so all reads/writes go through src/lib/dbService.ts.
export function getDb(): never {
  throw new Error('Use dbService instead of opening SQLite from the renderer process.');
}

export const db = new Proxy(
  {},
  {
    get() {
      return getDb();
    },
  }
) as never;

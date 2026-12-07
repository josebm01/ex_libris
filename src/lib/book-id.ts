const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Los ids de libro son UUID. Se valida antes de consultar: Postgres rechaza
 * cualquier otra cosa en una columna uuid, así que una URL mal escrita daría
 * un error en vez de un 404.
 */
export function isBookId(id: unknown): id is string {
  return typeof id === "string" && UUID.test(id);
}

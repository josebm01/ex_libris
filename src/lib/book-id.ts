const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Book ids are UUIDs. Check before querying: Postgres rejects anything else
 * in a uuid column, so a mistyped URL would be an error instead of a 404.
 */
export function isBookId(id: unknown): id is string {
  return typeof id === "string" && UUID.test(id);
}

import "server-only";
import { cacheLife } from "next/cache";
import { authorKey, cleanAuthor, isOpenLibraryKey } from "./authors";
import { isCountryCode } from "./countries";
import type { OpenLibraryAuthor } from "./types";

// Open Library y Wikidata piden que los clientes se identifiquen; a los que lo hacen les dan más límite.
const USER_AGENT = "ex-libris/0.1 (biblioteca personal)";
const TIMEOUT_MS = 5000;
// Se piden más de los que se muestran: el registro principal de un autor no
// siempre sale primero (para "haruki murakami" van antes copias con pocas obras).
const FETCH_LIMIT = 20;
const MAX_RESULTS = 8;

type SearchDoc = {
  key?: string;
  name?: string;
  alternate_names?: string[];
  birth_date?: string;
  death_date?: string;
  top_work?: string;
  work_count?: number;
};

const LATIN = /\p{Script=Latin}/u;

/**
 * El nombre a mostrar. Si el principal no está en alfabeto latino (村上春樹),
 * una variante que sí lo esté, mejor la que coincida con lo buscado.
 */
function displayName(doc: SearchDoc, query: string): string {
  const name = cleanAuthor(doc.name ?? "").replace(/[\s,;.]+$/, "");
  if (LATIN.test(name)) return name;
  const latin = (doc.alternate_names ?? [])
    .map((n) => cleanAuthor(n))
    // "Cixin Liu; Liu Cixin" son dos variantes juntas, no un nombre.
    .filter((n) => LATIN.test(n) && !n.includes(";"));
  const q = authorKey(query);
  // Primero las de menos mayúsculas: "Haruki Murakami" antes que "Haruki MURAKAMI".
  const byCase = [...latin].sort((a, b) => capitals(a) - capitals(b));
  return (
    byCase.find((n) => authorKey(n) === q) ??
    byCase.find((n) => authorKey(n).includes(q)) ??
    byCase[0] ??
    name
  );
}

const capitals = (name: string) => (name.match(/\p{Lu}/gu) ?? []).length;

/**
 * Registros que no son un autor: varios nombres juntos ("Paula Fox, Haruki
 * Murakami, …"), títulos entre comillas, notas entre paréntesis o textos
 * larguísimos.
 */
function looksLikeAuthor(name: string): boolean {
  return name.length <= 60 && (name.match(/,/g) ?? []).length <= 1 && !/["“”()]/.test(name);
}

/** "1927", "1927–2014" o null. Open Library guarda fechas en texto libre. */
function lifeYears(doc: SearchDoc): string | null {
  const year = (date?: string) => date?.match(/\d{3,4}/)?.[0] ?? null;
  const birth = year(doc.birth_date);
  const death = year(doc.death_date);
  if (birth && death) return `${birth}–${death}`;
  return birth ?? (death ? `†${death}` : null);
}

/**
 * Autores de Open Library para lo escrito, los de más obras primero. Se
 * guarda un día en caché: la misma búsqueda no vuelve a salir a la red. Lanza
 * un error si Open Library no responde, y entonces no se guarda en caché.
 */
export async function searchOpenLibraryAuthors(query: string): Promise<OpenLibraryAuthor[]> {
  
  "use cache";
  cacheLife("days");

  const url = new URL("https://openlibrary.org/search/authors.json");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(FETCH_LIMIT));
  url.searchParams.set("fields", "key,name,alternate_names,birth_date,death_date,top_work,work_count");

  const { docs = [] } = (await getJson(url)) as { docs?: SearchDoc[] };

  // Los nombres repetidos se dejan: pueden ser registros duplicados del mismo
  // autor o personas distintas (hay varios John Green), y su obra principal
  // es lo que permite elegir.
  return docs
    .filter((d) => isOpenLibraryKey(d.key) && d.name && (d.work_count ?? 0) > 0)
    .sort((a, b) => (b.work_count ?? 0) - (a.work_count ?? 0))
    .map((d) => ({
      key: d.key!,
      name: displayName(d, query),
      topWork: d.top_work ?? null,
      workCount: d.work_count ?? 0,
      years: lifeYears(d),
    }))
    .filter((a) => looksLikeAuthor(a.name))
    .slice(0, MAX_RESULTS);
}

async function getJson(url: string | URL, timeoutMs = TIMEOUT_MS): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} respondió ${res.status}`);
  return res.json();
}

type AuthorRecord = {
  type?: { key?: string };
  location?: string;
  remote_ids?: { wikidata?: string };
};

/** El id de Wikidata ("Q5878") de un autor de Open Library, o null si no lo tiene. */
async function wikidataId(olKey: string): Promise<string | null> {
  let author = (await getJson(`https://openlibrary.org/authors/${olKey}.json`)) as AuthorRecord;
  // Los registros fusionados con otro redirigen al principal.
  const target = author.location?.match(/^\/authors\/(OL\d+A)$/)?.[1];
  if (author.type?.key === "/type/redirect" && target) {
    author = (await getJson(`https://openlibrary.org/authors/${target}.json`)) as AuthorRecord;
  }
  const id = author.remote_ids?.wikidata;
  return typeof id === "string" && /^Q\d{1,12}$/.test(id) ? id : null;
}

/** Códigos ISO de una lista separada por comas, sin repetir y solo los que conocemos. */
const isoCodes = (list = "") => [...new Set(list.split(",").filter(isCountryCode))];

/**
 * El país de un autor según Wikidata: su ciudadanía si tiene una sola; si no,
 * el país actual de donde nació, siempre que no contradiga sus ciudadanías.
 * Null si no se sabe o es ambiguo. Los países que ya no existen
 * (Austria-Hungría) no tienen código, así que cuenta el lugar de nacimiento.
 */
async function wikidataCountry(id: string): Promise<string | null> {
  const query = `SELECT (GROUP_CONCAT(DISTINCT ?cit; separator=",") AS ?citizenship)
       (GROUP_CONCAT(DISTINCT ?born; separator=",") AS ?birthplace) WHERE {
  OPTIONAL { wd:${id} wdt:P27 ?c . ?c wdt:P297 ?cit . }
  OPTIONAL { wd:${id} wdt:P19 ?p . ?p wdt:P17 ?pc . ?pc wdt:P297 ?born . }
}`;
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  const data = (await getJson(url, 8000)) as {
    results?: { bindings?: { citizenship?: { value?: string }; birthplace?: { value?: string } }[] };
  };
  const row = data.results?.bindings?.[0];
  const citizenship = isoCodes(row?.citizenship?.value);
  const birthplace = isoCodes(row?.birthplace?.value);

  if (citizenship.length === 1) return citizenship[0];
  if (
    birthplace.length === 1 &&
    (citizenship.length === 0 || citizenship.includes(birthplace[0]))
  ) {
    return birthplace[0];
  }
  return null;
}

/**
 * El país sugerido para un autor de Open Library, a través de su id de
 * Wikidata; null si no lo tiene o no está claro. Se guarda una semana en
 * caché. Lanza un error si Open Library o Wikidata no responden, y entonces no
 * se guarda en caché.
 */
export async function getOpenLibraryAuthorCountry(olKey: string): Promise<string | null> {
  "use cache";
  cacheLife("weeks");

  const id = await wikidataId(olKey);
  return id ? wikidataCountry(id) : null;
}

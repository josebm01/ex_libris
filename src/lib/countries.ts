/**
 * Países de los que puede ser un autor, por código ISO 3166-1 alfa-2. Los
 * nombres están escritos a mano en vez de usar Intl.DisplayNames porque Node
 * y cada navegador nombran algunos países distinto, y eso rompería la
 * hidratación.
 */
const COUNTRY_NAMES: Record<string, string> = {
  AF: "Afganistán",
  AL: "Albania",
  DE: "Alemania",
  AD: "Andorra",
  AO: "Angola",
  AG: "Antigua y Barbuda",
  SA: "Arabia Saudita",
  DZ: "Argelia",
  AR: "Argentina",
  AM: "Armenia",
  AU: "Australia",
  AT: "Austria",
  AZ: "Azerbaiyán",
  BS: "Bahamas",
  BD: "Bangladés",
  BB: "Barbados",
  BH: "Baréin",
  BE: "Bélgica",
  BZ: "Belice",
  BJ: "Benín",
  BY: "Bielorrusia",
  MM: "Birmania",
  BO: "Bolivia",
  BA: "Bosnia y Herzegovina",
  BW: "Botsuana",
  BR: "Brasil",
  BN: "Brunéi",
  BG: "Bulgaria",
  BF: "Burkina Faso",
  BI: "Burundi",
  BT: "Bután",
  CV: "Cabo Verde",
  KH: "Camboya",
  CM: "Camerún",
  CA: "Canadá",
  QA: "Catar",
  TD: "Chad",
  CL: "Chile",
  CN: "China",
  CY: "Chipre",
  CO: "Colombia",
  KM: "Comoras",
  CG: "Congo",
  KP: "Corea del Norte",
  KR: "Corea del Sur",
  CI: "Costa de Marfil",
  CR: "Costa Rica",
  HR: "Croacia",
  CU: "Cuba",
  DK: "Dinamarca",
  DM: "Dominica",
  EC: "Ecuador",
  EG: "Egipto",
  SV: "El Salvador",
  AE: "Emiratos Árabes Unidos",
  ER: "Eritrea",
  SK: "Eslovaquia",
  SI: "Eslovenia",
  ES: "España",
  US: "Estados Unidos",
  EE: "Estonia",
  SZ: "Esuatini",
  ET: "Etiopía",
  PH: "Filipinas",
  FI: "Finlandia",
  FJ: "Fiyi",
  FR: "Francia",
  GA: "Gabón",
  GM: "Gambia",
  GE: "Georgia",
  GH: "Ghana",
  GD: "Granada",
  GR: "Grecia",
  GT: "Guatemala",
  GN: "Guinea",
  GQ: "Guinea Ecuatorial",
  GW: "Guinea-Bisáu",
  GY: "Guyana",
  HT: "Haití",
  HN: "Honduras",
  HK: "Hong Kong",
  HU: "Hungría",
  IN: "India",
  ID: "Indonesia",
  IQ: "Irak",
  IR: "Irán",
  IE: "Irlanda",
  IS: "Islandia",
  MH: "Islas Marshall",
  SB: "Islas Salomón",
  IL: "Israel",
  IT: "Italia",
  JM: "Jamaica",
  JP: "Japón",
  JO: "Jordania",
  KZ: "Kazajistán",
  KE: "Kenia",
  KG: "Kirguistán",
  KI: "Kiribati",
  XK: "Kosovo",
  KW: "Kuwait",
  LA: "Laos",
  LS: "Lesoto",
  LV: "Letonia",
  LB: "Líbano",
  LR: "Liberia",
  LY: "Libia",
  LI: "Liechtenstein",
  LT: "Lituania",
  LU: "Luxemburgo",
  MK: "Macedonia del Norte",
  MG: "Madagascar",
  MY: "Malasia",
  MW: "Malaui",
  MV: "Maldivas",
  ML: "Malí",
  MT: "Malta",
  MA: "Marruecos",
  MU: "Mauricio",
  MR: "Mauritania",
  MX: "México",
  FM: "Micronesia",
  MD: "Moldavia",
  MC: "Mónaco",
  MN: "Mongolia",
  ME: "Montenegro",
  MZ: "Mozambique",
  NA: "Namibia",
  NR: "Nauru",
  NP: "Nepal",
  NI: "Nicaragua",
  NE: "Níger",
  NG: "Nigeria",
  NO: "Noruega",
  NZ: "Nueva Zelanda",
  OM: "Omán",
  NL: "Países Bajos",
  PK: "Pakistán",
  PW: "Palaos",
  PS: "Palestina",
  PA: "Panamá",
  PG: "Papúa Nueva Guinea",
  PY: "Paraguay",
  PE: "Perú",
  PL: "Polonia",
  PT: "Portugal",
  PR: "Puerto Rico",
  GB: "Reino Unido",
  CF: "República Centroafricana",
  CZ: "República Checa",
  CD: "República Democrática del Congo",
  DO: "República Dominicana",
  RW: "Ruanda",
  RO: "Rumania",
  RU: "Rusia",
  WS: "Samoa",
  KN: "San Cristóbal y Nieves",
  SM: "San Marino",
  VC: "San Vicente y las Granadinas",
  LC: "Santa Lucía",
  ST: "Santo Tomé y Príncipe",
  SN: "Senegal",
  RS: "Serbia",
  SC: "Seychelles",
  SL: "Sierra Leona",
  SG: "Singapur",
  SY: "Siria",
  SO: "Somalia",
  LK: "Sri Lanka",
  ZA: "Sudáfrica",
  SD: "Sudán",
  SS: "Sudán del Sur",
  SE: "Suecia",
  CH: "Suiza",
  SR: "Surinam",
  TH: "Tailandia",
  TW: "Taiwán",
  TZ: "Tanzania",
  TJ: "Tayikistán",
  TL: "Timor Oriental",
  TG: "Togo",
  TO: "Tonga",
  TT: "Trinidad y Tobago",
  TN: "Túnez",
  TM: "Turkmenistán",
  TR: "Turquía",
  TV: "Tuvalu",
  UA: "Ucrania",
  UG: "Uganda",
  UY: "Uruguay",
  UZ: "Uzbekistán",
  VU: "Vanuatu",
  VA: "Vaticano",
  VE: "Venezuela",
  VN: "Vietnam",
  YE: "Yemen",
  DJ: "Yibuti",
  ZM: "Zambia",
  ZW: "Zimbabue",
};

/** Otros nombres con los que se busca un país. */
const ALIASES: Record<string, string[]> = {
  US: ["EE. UU.", "EEUU", "USA", "Norteamérica"],
  GB: ["Inglaterra", "Escocia", "Gales", "Irlanda del Norte", "Gran Bretaña", "UK"],
  NL: ["Holanda"],
  MM: ["Myanmar"],
  CZ: ["Chequia"],
  SZ: ["Suazilandia"],
  CI: ["Côte d'Ivoire"],
  TL: ["Timor-Leste"],
  VA: ["Santa Sede"],
  KR: ["Corea"],
  CD: ["Congo-Kinshasa"],
  CG: ["Congo-Brazzaville"],
  MK: ["Macedonia"],
  AE: ["Emiratos", "Dubái"],
  BY: ["Belarús"],
  IR: ["Persia"],
  LK: ["Ceilán"],
};

/** En minúsculas y sin acentos, para que "peru" encuentre "Perú". */
function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** Todos los países, en orden alfabético por su nombre en español. */
export const COUNTRIES: { code: string; name: string }[] = Object.entries(
  COUNTRY_NAMES,
)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

const SEARCHABLE = COUNTRIES.map((c) => ({
  ...c,
  names: [c.name, ...(ALIASES[c.code] ?? [])].map(fold),
}));

/**
 * Países que coinciden con lo escrito, por nombre, nombre alternativo o
 * código ISO, sin importar mayúsculas ni acentos. Primero van los nombres que
 * empiezan con el texto. Una búsqueda vacía devuelve todos los países.
 */
export function searchCountries(query: string): { code: string; name: string }[] {
  const q = fold(query);
  if (!q) return COUNTRIES;
  const starts: typeof COUNTRIES = [];
  const contains: typeof COUNTRIES = [];
  for (const { code, name, names } of SEARCHABLE) {
    if (names.some((n) => n.startsWith(q)) || code.toLowerCase() === q) {
      starts.push({ code, name });
    } else if (names.some((n) => n.includes(q))) {
      contains.push({ code, name });
    }
  }
  return [...starts, ...contains];
}

export function isCountryCode(value: unknown): value is string {
  return typeof value === "string" && Object.hasOwn(COUNTRY_NAMES, value);
}

export function countryName(code: string): string {
  return COUNTRY_NAMES[code] ?? code;
}

/** El emoji de la bandera: cada letra del código como símbolo indicador regional. */
export function countryFlag(code: string): string {
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

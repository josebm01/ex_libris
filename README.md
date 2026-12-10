# Ex Libris

Registro personal en Next.js de los libros que has leído y de los que quieres leer. Los libros se añaden a mano y se guardan en Postgres. Cada usuario entra con su cuenta de Google y tiene su propia biblioteca.

## Funciones

- **Cuentas**: se entra con Google. El registro está cerrado: solo entran los correos de `OWNER_EMAIL` y `ALLOWED_EMAILS`. Cada usuario ve y edita solo sus libros, sus géneros y sus autores.
- **Registro manual**: título, autores (con su país), uno o varios géneros, año de publicación, páginas, si ya lo leíste, lo estás leyendo o quieres leerlo, cuándo lo empezaste y cuándo lo terminaste, calificación de 1 a 5 estrellas, descripción/sinopsis, notas y portada.
- **Fechas de lectura**: el inicio y el fin admiten solo el año, año y mes, o la fecha completa, según lo que recuerdes; "Hoy" pone la fecha del día. Con día de inicio y de fin se muestra cuántos días tardaste. Un libro en lectura se termina desde su ficha con "Lo terminé hoy".
- **Sugerencias de autores**: al escribir un autor salen primero los de tu biblioteca, luego "Añadir «…»" (Enter lo guarda tal como lo escribiste) y debajo los de Open Library, con su obra principal, número de obras y años para distinguir homónimos. Si un autor no está en Open Library, o Open Library no responde, se añade a mano como siempre. Los nombres que ya tienes no cambian. Al elegir uno de Open Library que no tiene país, se sugiere el de Wikidata (su ciudadanía si tiene una sola; si no, el país donde nació, si no contradice sus ciudadanías); se puede cambiar antes de guardar, y si es ambiguo no se sugiere nada.
- **País del autor**: se busca escribiendo, sin importar acentos ni mayúsculas, y también por nombres alternativos ("Holanda", "USA", "Inglaterra") o por código ("mx"). El país se guarda en el autor, no en el libro: aplica a todos sus libros.
- **Foto del autor**: se sube desde la fila de cada autor en el formulario (clic en el círculo). Se recorta en cuadrado y se reduce a 256×256 en el navegador. Como el país, es del autor y aparece en la ficha de todos sus libros.
- **Por leer**: una lista aparte con los libros que quieres leer. Se añaden con el mismo formulario (eligiendo "Quiero leerlo") y no cuentan en la biblioteca ni en las estadísticas. Desde la lista o desde la ficha, "Empezar hoy" lo pasa a la biblioteca como "Leyendo ahora" y "Lo terminé hoy" como leído; para otra fecha, se edita el libro y se elige "Ya lo leí".
- **Inicio**: arriba, lo que estás leyendo. Debajo, estadísticas de lo que has terminado (total, leídos este año, autores distintos, páginas), libros por mes de los últimos 12 meses (solo los que tienen mes de fin), por género (un libro con varios cuenta en cada uno), autores más leídos, por año de lectura, por década de publicación, por calificación (con la media) y por país del autor. Debajo, los últimos añadidos.
- **Biblioteca**: tus libros en un estante, vistos por la portada o por el lomo (`?view=spines`). Se puede filtrar por título, autor, año de lectura (o "Leyendo ahora", `?year=reading`), género o país del autor, y ordenar por fecha en que se añadió, fecha de lectura, título, autor, año de publicación o calificación.
- **Detalle**: ficha del libro, con sus autores y su país, su descripción y notas. Muestra cuándo lo empezaste y lo terminaste. Desde ahí se califica con estrellas, se marca como terminado, se edita o se elimina.
- **Ajustes**: gestiona tu lista de géneros (añadir, renombrar, eliminar). Cada usuario empieza con 18 géneros iniciales. Al eliminar un género, se quita de sus libros; no se borra ningún libro.

## Arrancar

Necesitas Docker para la base de datos.

```bash
npm install
npm run db:up                 # Postgres en Docker
npx prisma migrate deploy     # crea las tablas
npm run dev
```

Abre http://localhost:3000.

### Variables de entorno

Van en tres archivos, todos fuera de git (detalle en `.env.example`). Next y `prisma.config.ts` eligen el de cada entorno según `NODE_ENV`, y ese tiene prioridad sobre `.env`:

| Archivo | Cuándo se usa | Contenido |
|---|---|---|
| `.env` | Siempre | Lo compartido: cliente de Google, `OWNER_EMAIL`, `ALLOWED_EMAILS`. |
| `.env.development.local` | `npm run dev`, `npm run db:migrate` | Postgres de Docker, secreto y URL del login en localhost. |
| `.env.production.local` | `npm run build`, `npm start`, `npm run db:deploy` | Base de Neon (rama `production`), secreto propio y URL pública. |

## Producción (Neon)

La base de producción es el proyecto de Neon `ex_libris` (`blue-base-28454962`), rama `production`. El repo está enlazado con `neon init` (archivo `.neon`, fuera de git). La app usa `DATABASE_URL` (con pooler) y Prisma migra con `DATABASE_URL_UNPOOLED` (conexión directa), porque el pooler de Neon no sirve para migraciones.

```bash
neon env pull --branch production --file .env.production.local   # rellena o renueva las variables de Neon
npm run db:deploy                                                 # aplica las migraciones en Neon
```

Ojo: `neon env pull` sin `--file` escribe en `.env`. En desarrollo no pasa nada (`.env.development.local` define las dos URLs de base de datos y tiene prioridad), pero conviene no dejarlas ahí.

Donde despliegues la app no se leen estos archivos: copia allí las variables de `.env` y `.env.production.local`, con `BETTER_AUTH_URL` igual a la URL pública.

### Login con Google

1. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials) crea un **ID de cliente de OAuth** de tipo *Aplicación web*.
2. En **URIs de redireccionamiento autorizados** agrega `http://localhost:3000/api/auth/callback/google` (y en producción `https://tu-dominio/api/auth/callback/google`).
3. Copia el ID y el secreto a `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, y genera `BETTER_AUTH_SECRET` con `openssl rand -base64 32`. En producción, `BETTER_AUTH_URL` es la URL pública de la app.
4. Pon tu correo de Google en `OWNER_EMAIL` y los de quienes quieras invitar en `ALLOWED_EMAILS`, separados por comas. Si los dos están vacíos, no entra nadie. Quitar un correo de la lista le cierra el acceso, aunque tenga sesión abierta.

**Datos anteriores a las cuentas.** La migración `users` asignó los libros, géneros y autores que ya existían a un usuario provisional (`pending-owner`), que no puede iniciar sesión. La primera vez que entra `OWNER_EMAIL`, esos datos pasan a su cuenta y el provisional se borra. Por eso `OWNER_EMAIL` tiene que estar puesto **antes** de tu primer inicio de sesión.

## Base de datos local

| Campo | Valor |
|---|---|
| Host | `localhost` |
| Puerto | `5435` |
| Base de datos / usuario / contraseña | `book_app` |

URL: `postgresql://book_app:book_app@localhost:5435/book_app`. Sirve para cualquier cliente (TablePlus, DBeaver, DataGrip…).

| Comando | Qué hace |
|---|---|
| `npm run db:up` / `npm run db:down` | Arranca / para el contenedor (los datos se conservan en el volumen `db-data`) |
| `npm run db:studio` | Prisma Studio: explorar y editar los datos en el navegador |
| `npm run db:psql` | Consola `psql` dentro del contenedor |
| `npm run db:migrate` | Tras cambiar `prisma/schema.prisma`, crea y aplica una migración |

### Tablas

| Tabla | Contenido |
|---|---|
| `books` | Un libro por fila, con id UUID y su dueño en `user_id`. Los autores van por nombre en `authors` (`text[]`). `status` es `want` (por leer: en la lista "Por leer", fuera de la biblioteca), `reading` o `read`. `started_on` y `finished_on` (`date`) son el inicio y el fin de la lectura, cada una con su precisión en `started_precision` / `finished_precision` (`year`, `month` o `day`): con `month` el día guardado es 1 de relleno, con `year` también el mes. Unos `CHECK` exigen que fecha y precisión vayan juntas, que el relleno sea siempre 1 que un libro en lectura no tenga fecha de fin y que uno por leer no tenga ninguna fecha. `rating` es la calificación de 1 a 5 (null sin calificar; un `CHECK` impide otros valores). La portada subida va en `cover_image` (`bytea`) y su tipo en `cover_image_type`. |
| `authors` | Datos del autor que no dependen del libro: su país (`country`, código ISO 3166-1 de dos letras) y su foto (`photo`, `bytea`, con su tipo en `photo_type`; se sirve en `/author/photo?key=…`). `ol_key` es su clave en Open Library ("OL27363A") si se eligió de sus sugerencias; null si se escribió a mano. La clave es (`user_id`, `key`), donde `key` es el nombre sin mayúsculas ni acentos, así que "García Márquez" y "garcia marquez" comparten país dentro de la biblioteca de cada usuario. |
| `genres` | La lista de géneros de Ajustes de cada usuario (`user_id`); el nombre es único por usuario. Al registrarse, cada usuario recibe los 18 de `DEFAULT_GENRES` (`src/lib/genre.ts`). Los libros los enlazan por `book_genres`. |
| `book_genres` | Los géneros de cada libro (`book_id`, `genre_id`); un libro puede tener varios o ninguno. Al borrar un libro o un género se borran sus filas. |
| `users`, `sessions`, `accounts`, `verifications` | Tablas de Better Auth: usuarios, sesiones iniciadas, la cuenta de Google enlazada y los valores temporales del flujo de OAuth. Al borrar un usuario se borran en cascada sus libros, géneros, autores y sesiones. |

Después de aplicar una migración, reinicia `npm run dev`. En desarrollo, el cliente de Prisma se queda en memoria entre recargas y no ve las columnas nuevas hasta reiniciar.

## Cómo está hecho

| Ruta | Qué hace |
| --- | --- |
| `/login` | Iniciar sesión con Google. Sin sesión, todas las demás páginas redirigen aquí. |
| `/api/auth/*` | Rutas de Better Auth (inicio de sesión, callback de Google, sesión, cierre). |
| `/` | Inicio: estadísticas y últimos añadidos. |
| `/library` | Biblioteca; el filtro y el orden se aplican en el cliente. `?view=spines` abre la vista de lomos (el antiguo `?vista=lomos` también funciona). |
| `/book/new` | Añadir un libro. |
| `/to-read` | La lista "Por leer". |
| `/to-read/new` | Añadir un libro a "Por leer" (el formulario de siempre, empezando en "Quiero leerlo"). |
| `/book/[id]` | Detalle de un libro. |
| `/book/[id]/edit` | Editar un libro. |
| `/book/[id]/cover` | Sirve la portada subida (con caché larga y `?v=` para invalidarla al cambiarla). |
| `/author/photo?key=…` | Sirve la foto de un autor (la clave va en la query porque lleva espacios y signos; caché larga con `?v=`). |
| `/settings` | Ajustes: gestión de géneros. |
| `/api/authors/search?q=…` | Sugerencias de autores de Open Library para el formulario (JSON; 401 sin sesión, lista vacía y 502 si Open Library falla). |
| `/api/authors/country?key=OL…A` | País sugerido para un autor de Open Library, a través de su id de Wikidata (`{ country: "AR" }` o `null`; caché de una semana). |

- `src/lib/auth.ts`: configuración de Better Auth (Google, sesiones en Postgres con su adaptador de Prisma, lista de correos permitidos, preparación de usuarios nuevos) y `requireUser()`.
- `src/proxy.ts`: sin sesión redirige a `/login`. Es solo para la navegación: **la protección real es `requireUser()`**, que llaman todas las lecturas de `collection.ts` y todas las Server Actions, y que da el id con el que se filtra cada consulta. Toda consulta nueva tiene que filtrar por `userId`; un id de otro usuario se trata igual que uno que no existe.
- `src/lib/collection.ts`: lecturas de libros, géneros y autores del usuario (Prisma 7 con `@prisma/adapter-pg`), solo en el servidor.
- `src/lib/collection-actions.ts` y `src/lib/genre-actions.ts`: Server Actions para crear, editar y eliminar libros y géneros. Validan todo lo que llega del navegador.
- `src/lib/stats.ts`: calcula las estadísticas del inicio a partir de la lista de libros.
- `src/lib/reading-date.ts`: fechas de lectura parciales (año, mes o día): validar, comparar, formatear, contar días y convertir a/desde la columna `date`. "Hoy" se calcula siempre en el navegador, porque el servidor puede estar en otra zona horaria; el servidor solo admite un día de margen.
- `src/lib/countries.ts`: la lista de países con su nombre en español, su bandera y la búsqueda. Los nombres están escritos a mano en vez de salir de `Intl.DisplayNames`, porque Node y cada navegador nombran algunos países distinto y eso rompería la hidratación.
- `src/lib/authors.ts`: `authorKey()`, la clave que agrupa variantes de un mismo autor; la usan las estadísticas, las sugerencias del formulario y la tabla `authors`.
- `src/lib/open-library.ts`: busca autores en Open Library (`/search/authors.json`) con un `User-Agent` propio y guarda cada búsqueda un día en caché (`'use cache'` + `cacheLife("days")`). Ordena por número de obras, descarta registros que no son un autor (varios nombres juntos, notas entre paréntesis) y, si el nombre no está en alfabeto latino (村上春樹), usa una variante que sí lo esté. También saca el país sugerido de un autor: de su ficha toma el id de Wikidata y consulta ahí su ciudadanía (P27) y su lugar de nacimiento (P19).
- `src/lib/book-id.ts`: valida que un id sea un UUID antes de consultarlo; un id inválido en la URL muestra "no encontrado" en vez de un error.
- `src/components/` está ordenado por área:

  | Carpeta | Contenido |
  |---|---|
  | `auth/` | Botones de iniciar sesión con Google y de cerrar sesión. |
  | `layout/` | Cabecera, navegación y menú de usuario. |
  | `book/` | Ficha del libro: portada, calificación, paneles "Leyendo ahora" y "Por leer", eliminar. |
  | `book-form/` | Formulario de añadir/editar y sus campos (autores, país, fecha de lectura). |
  | `library/` | Estante de portadas, vista de lomos, filtros de la biblioteca y biblioteca vacía. |
  | `stats/` | Resumen y gráficas del inicio. |
  | `settings/` | Gestión de géneros. |
  | `to-read/` | La lista "Por leer". |
  | `ui/` | Piezas genéricas reutilizables (estrellas). |

  Los imports entre componentes usan la ruta completa (`@/components/book/book-cover`), no relativa.
- Las portadas se reducen en el navegador antes de subirlas (máx. 400×600, JPEG).
- Las URLs antiguas `/book/custom-<uuid>` y `/collection` redirigen a las nuevas (`next.config.ts`).

Hecho con Next.js 16 (App Router, Cache Components), Prisma 7, PostgreSQL 17, Better Auth y Tailwind CSS 4.

# Ex Libris

Registro personal en Next.js de los libros que has leído. Los libros se añaden a mano y se guardan en Postgres: no depende de ningún API externo.

## Funciones

- **Registro manual**: título, autores (con su país), género, año de publicación, páginas, año en que lo leíste (o "no lo recuerdo"), calificación de 1 a 5 estrellas, descripción/sinopsis, notas y portada.
- **País del autor**: se busca escribiendo, sin importar acentos ni mayúsculas, y también por nombres alternativos ("Holanda", "USA", "Inglaterra") o por código ("mx"). El país se guarda en el autor, no en el libro: aplica a todos sus libros.
- **Inicio**: estadísticas de lo que has leído (total, leídos este año, autores distintos, páginas), libros por mes de los últimos 12 meses, por género, autores más leídos, por año de lectura, por década de publicación, por calificación (con la media) y por país del autor. Debajo, los últimos añadidos.
- **Biblioteca**: tus libros en un estante, vistos por la portada o por el lomo (`?view=spines`). Se puede filtrar por título, autor, género o país del autor, y ordenar por fecha en que se añadió, título, autor, año de publicación o calificación.
- **Detalle**: ficha del libro, con sus autores y su país, su descripción y notas. Desde ahí se califica con estrellas, se edita, se cambia el año en que lo leíste o se elimina.
- **Ajustes**: gestiona la lista de géneros (añadir, renombrar, eliminar). Al eliminar un género, sus libros se quedan sin género; no se borra ningún libro.

## Arrancar

Necesitas Docker para la base de datos.

```bash
npm install
npm run db:up                 # Postgres en Docker
npx prisma migrate deploy     # crea las tablas y la lista inicial de géneros
npm run dev
```

Abre http://localhost:3000. `DATABASE_URL` va en `.env` (ver `.env.example`).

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
| `books` | Un libro por fila, con id UUID. Los autores van por nombre en `authors` (`text[]`). `read_year` es el año en que lo leíste (null si no lo recuerdas). `rating` es la calificación de 1 a 5 (null sin calificar; un `CHECK` impide otros valores). La portada subida va en `cover_image` (`bytea`) y su tipo en `cover_image_type`. |
| `authors` | Datos del autor que no dependen del libro: por ahora su país (`country`, código ISO 3166-1 de dos letras). La clave `key` es el nombre sin mayúsculas ni acentos, así que "García Márquez" y "garcia marquez" comparten país. Solo tienen fila los autores a los que se les ha puesto país. |
| `genres` | La lista de géneros de Ajustes. La migración `genres` carga 18 géneros iniciales. `books.genre_id` apunta aquí; al borrar un género queda en null. |

Después de aplicar una migración, reinicia `npm run dev`. En desarrollo, el cliente de Prisma se queda en memoria entre recargas y no ve las columnas nuevas hasta reiniciar.

## Cómo está hecho

| Ruta | Qué hace |
| --- | --- |
| `/` | Inicio: estadísticas y últimos añadidos. |
| `/library` | Biblioteca; el filtro y el orden se aplican en el cliente. `?view=spines` abre la vista de lomos (el antiguo `?vista=lomos` también funciona). |
| `/book/new` | Añadir un libro. |
| `/book/[id]` | Detalle de un libro. |
| `/book/[id]/edit` | Editar un libro. |
| `/book/[id]/cover` | Sirve la portada subida (con caché larga y `?v=` para invalidarla al cambiarla). |
| `/settings` | Ajustes: gestión de géneros. |

- `src/lib/collection.ts`: lecturas de libros y géneros (Prisma 7 con `@prisma/adapter-pg`), solo en el servidor. Llama a `connection()` para que nada de la base se consulte durante el build.
- `src/lib/collection-actions.ts` y `src/lib/genre-actions.ts`: Server Actions para crear, editar y eliminar libros y géneros. Validan todo lo que llega del navegador.
- `src/lib/stats.ts`: calcula las estadísticas del inicio a partir de la lista de libros.
- `src/lib/countries.ts`: la lista de países con su nombre en español, su bandera y la búsqueda. Los nombres están escritos a mano en vez de salir de `Intl.DisplayNames`, porque Node y cada navegador nombran algunos países distinto y eso rompería la hidratación.
- `src/lib/authors.ts`: `authorKey()`, la clave que agrupa variantes de un mismo autor; la usan las estadísticas, las sugerencias del formulario y la tabla `authors`.
- `src/lib/book-id.ts`: valida que un id sea un UUID antes de consultarlo; un id inválido en la URL muestra "no encontrado" en vez de un error.
- `src/components/` está ordenado por área:

  | Carpeta | Contenido |
  |---|---|
  | `layout/` | Cabecera y navegación. |
  | `book/` | Ficha del libro: portada, calificación, año de lectura, eliminar. |
  | `book-form/` | Formulario de añadir/editar y sus campos (autores, país). |
  | `library/` | Estante de portadas, vista de lomos, filtros de la biblioteca y biblioteca vacía. |
  | `stats/` | Resumen y gráficas del inicio. |
  | `settings/` | Gestión de géneros. |
  | `ui/` | Piezas genéricas reutilizables (estrellas). |

  Los imports entre componentes usan la ruta completa (`@/components/book/book-cover`), no relativa.
- Las portadas se reducen en el navegador antes de subirlas (máx. 400×600, JPEG).
- Las URLs antiguas `/book/custom-<uuid>` y `/collection` redirigen a las nuevas (`next.config.ts`).

La app no tiene login: quien pueda abrirla ve y edita la misma biblioteca. Para usarla en local está bien; antes de desplegarla habría que añadir autenticación.

Hecho con Next.js 16 (App Router, Cache Components), Prisma 7, PostgreSQL 17 y Tailwind CSS 4.

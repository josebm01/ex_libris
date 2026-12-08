import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { DEFAULT_GENRES } from "./genre";
import { prisma } from "./prisma";

/**
 * Usuario provisional al que la migración `users` asignó los datos que ya
 * existían. No puede iniciar sesión: no tiene cuenta de Google enlazada.
 */
const PENDING_OWNER_ID = "pending-owner";

const SESSION_SECONDS = 30 * 24 * 60 * 60;

function emailList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** El correo del dueño de los datos que ya existían (`OWNER_EMAIL`). */
function ownerEmail(): string | null {
  return emailList(process.env.OWNER_EMAIL)[0] ?? null;
}

/**
 * Registro cerrado: solo entran `OWNER_EMAIL` y los correos de
 * `ALLOWED_EMAILS` (separados por comas). Si las dos están vacías, no entra
 * nadie.
 */
function isAllowedEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  const clean = email.trim().toLowerCase();
  return clean === ownerEmail() || emailList(process.env.ALLOWED_EMAILS).includes(clean);
}

/**
 * Prepara a un usuario recién creado. Si es el dueño, recibe los libros,
 * géneros y autores del usuario provisional, que luego se borra. Si se queda
 * sin géneros (cualquier otro usuario), recibe la lista inicial.
 */
async function setUpNewUser(user: { id: string; email: string }) {
  if (user.email.trim().toLowerCase() === ownerEmail()) {
    const from = { where: { userId: PENDING_OWNER_ID }, data: { userId: user.id } };
    // Primero se mueven los datos y después se borra el provisional: al
    // borrarlo, la cascada eliminaría lo que todavía tuviera.
    await prisma.$transaction([
      prisma.book.updateMany(from),
      prisma.genre.updateMany(from),
      prisma.author.updateMany(from),
      prisma.user.deleteMany({ where: { id: PENDING_OWNER_ID } }),
    ]);
  }

  const genres = await prisma.genre.count({ where: { userId: user.id } });
  if (genres === 0) {
    await prisma.genre.createMany({
      data: DEFAULT_GENRES.map((name) => ({ userId: user.id, name })),
      skipDuplicates: true,
    });
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: SESSION_SECONDS,
    // La sesión se valida contra la base como mucho cada 5 minutos; entre
    // tanto basta la cookie firmada. Así el proxy no consulta la base en
    // cada petición.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  user: {
    // Corre en cada inicio de sesión con Google, con el correo que reporta Google.
    validateUserInfo: ({ user }) =>
      isAllowedEmail(user.email) ? undefined : { error: "email_not_allowed" },
  },
  databaseHooks: {
    user: {
      create: { after: (user) => setUpNewUser(user) },
    },
  },
  advanced: {
    cookiePrefix: "ex-libris",
  },
  // Los errores del flujo de Google (correo rechazado, cancelación) regresan a /login?error=…
  onAPIError: { errorURL: "/login" },
});

export type SessionUser = { id: string; name: string; email: string };

/**
 * Usuario de la sesión, o `null` si no hay sesión válida o su correo ya no
 * está permitido (quitarlo de la lista le cierra el acceso).
 */
export async function getSessionUser(requestHeaders: Headers): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session || !isAllowedEmail(session.user.email)) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
}

/** Usuario de la petición actual; se lee una sola vez por petición. */
export const getCurrentUser = cache(async () => getSessionUser(await headers()));

/**
 * Para las lecturas y las Server Actions: no confían en el proxy y vuelven a
 * verificar la sesión. Sin sesión, mandan a /login.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

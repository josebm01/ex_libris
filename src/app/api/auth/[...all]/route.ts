import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

/** Rutas de Better Auth: inicio de sesión con Google, callback, sesión y cierre. */
export const { GET, POST } = toNextJsHandler(auth);

"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const ERROR_MESSAGES: Record<string, string> = {
  email_not_allowed:
    "Esta cuenta de Google todavía no tiene acceso. Por ahora el registro es solo por invitación.",
};

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

/** Lee `?error=`, que deja Better Auth al rechazar el inicio de sesión; va dentro de Suspense. */
export function GoogleSignInButton() {
  const error = useSearchParams().get("error");
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    // Redirige a Google; solo vuelve aquí si no se pudo iniciar el flujo.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/login",
    });
    if (error) setPending(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-center text-sm text-red-600 dark:text-red-400">
          {ERROR_MESSAGES[error] ?? "No se pudo iniciar sesión. Inténtalo de nuevo."}
        </p>
      )}
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="flex items-center justify-center gap-3 rounded-md border border-stone-300 bg-white px-4 py-3 text-sm font-medium hover:bg-stone-100 disabled:cursor-wait disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800"
      >
        <GoogleLogo />
        {pending ? "Abriendo Google…" : "Continuar con Google"}
      </button>
    </div>
  );
}

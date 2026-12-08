import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <div className="flex w-full max-w-sm flex-col gap-8 rounded-lg border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col items-center gap-3 text-center">
          <span aria-hidden className="text-4xl">
            📚
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ex Libris</h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              Inicia sesión para ver tu biblioteca.
            </p>
          </div>
        </div>
        <Suspense>
          <GoogleSignInButton />
        </Suspense>
      </div>
    </div>
  );
}

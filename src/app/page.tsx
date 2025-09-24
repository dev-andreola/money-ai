"use client";
import { signIn, signOut, useSession } from "next-auth/react";

export default function Home() {
  const { data: session } = useSession();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-10">
      <main className="flex flex-col items-center gap-4">
        <h1 className="text-3xl font-bold">Finance MVP</h1>
        {!session ? (
          <button
            className="rounded bg-black px-4 py-2 text-white"
            onClick={() => signIn("google")}
          >
            Entrar com Google
          </button>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <p>Olá, {session.user?.name}</p>
            <a className="underline" href="/dashboard">
              Ir para o Dashboard
            </a>
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              Sair
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

import { cookies } from "next/headers";
import Dashboard from "@/components/Dashboard";
import SignOutButton from "@/components/SignOutButton";
import { SESSION_COOKIE, readSessionToken } from "@/lib/session";

export default async function Home() {
  const isDemo = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value) === "demo";

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold sm:text-4xl">Multimodal RAG System</h1>
        <SignOutButton label={isDemo ? "Leave demo" : "Sign out"} />
      </header>
      <Dashboard isDemo={isDemo} />
    </main>
  );
}

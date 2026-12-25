import Dashboard from "@/components/Dashboard";
import SignOutButton from "@/components/SignOutButton";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold sm:text-4xl">Multimodal RAG System</h1>
        <SignOutButton />
      </header>
      <Dashboard />
    </main>
  );
}

import { connection } from "next/server";
import LoginForm from "@/components/LoginForm";
import { isDemoAvailable } from "@/lib/demo";

export default async function LoginPage() {
  await connection(); // check for demo files on every visit, not once at build time
  const demoAvailable = await isDemoAvailable();

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <LoginForm demoAvailable={demoAvailable} />
    </main>
  );
}

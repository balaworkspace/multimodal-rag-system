"use client";

import { useState } from "react";
import { callApi, errorMessage } from "@/lib/api-client";

export default function LoginForm({ demoAvailable }: { demoAvailable: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const signIn = async (credentials: { password: string } | { demo: true }) => {
    setIsLoading(true);
    setError("");

    try {
      await callApi("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      window.location.assign("/");
    } catch (error) {
      setError(errorMessage(error));
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn({ password });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel glow-accent animate-fade-in-up w-full max-w-sm rounded-xl p-8">
      <h1 className="text-2xl font-bold">Multimodal RAG System</h1>
      <label htmlFor="password" className="mt-6 block text-sm text-slate-300">
        Password
      </label>
      <input
        id="password"
        type="password"
        autoComplete="current-password"
        autoFocus
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        aria-describedby="login-error"
        className="mt-2 w-full rounded-lg border border-indigo-500/20 bg-slate-950/60 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      <p id="login-error" role="alert" className="mt-2 text-sm text-red-300">
        {error}
      </p>
      <button
        type="submit"
        disabled={isLoading}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
      >
        {isLoading ? "Signing in..." : "Sign in"}
      </button>

      {demoAvailable && (
        <div className="mt-6 border-t border-indigo-500/15 pt-6">
          <button
            type="button"
            onClick={() => signIn({ demo: true })}
            disabled={isLoading}
            className="w-full rounded-lg border border-indigo-400/50 px-4 py-2 font-medium text-indigo-200 transition-colors hover:bg-indigo-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Try the demo
          </button>
          <p className="mt-2 text-sm text-slate-400">No password needed. Ask questions about a sample document.</p>
        </div>
      )}
    </form>
  );
}

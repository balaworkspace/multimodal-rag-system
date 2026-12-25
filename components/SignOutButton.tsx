"use client";

export default function SignOutButton({ label }: { label: string }) {
  const handleSignOut = async () => {
    // Leave even if the request fails, for example because the session had already ended
    await fetch("/api/session", { method: "DELETE" }).catch(() => null);
    window.location.assign("/login");
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="shrink-0 rounded-lg border border-indigo-500/20 px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-indigo-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
    >
      {label}
    </button>
  );
}

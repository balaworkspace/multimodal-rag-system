"use client";

import { useState, useRef, useEffect } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { callApi, errorMessage } from "@/lib/api-client";

type Message = {
  role: "user" | "ai";
  content: string;
};

export default function ChatUI() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Keep the newest message in view, scrolling the chat box but not the whole page
  const historyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const history = historyRef.current;
    history?.scrollTo({ top: history.scrollHeight });
  }, [messages]);

  // Fills in the last message, which is the AI placeholder
  const setAnswer = (content: string) =>
    setMessages((prev) => [...prev.slice(0, -1), { role: "ai", content }]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput(""); // Clear input box

    // Show the question immediately, with an empty AI message that we fill as the stream comes in
    setMessages((prev) => [...prev, { role: "user", content: userMessage }, { role: "ai", content: "" }]);
    setIsLoading(true);

    try {
      const response = await callApi("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });

      // Read the stream chunk by chunk
      const reader = response.body!.getReader();
      const decoder = new TextDecoder("utf-8");
      let aiText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        aiText += decoder.decode(value, { stream: true });
        setAnswer(aiText);
      }
      if (!aiText) setAnswer("Sorry, I could not come up with an answer. Try asking in a different way.");
    } catch (error) {
      console.error("Chat error:", error);
      setAnswer(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="glass-panel glow-accent mt-6 flex h-[min(600px,80vh)] flex-col overflow-hidden rounded-xl">
      <h2 className="border-b border-indigo-500/15 px-6 py-4 text-lg font-semibold">3. Ask Your Data</h2>

      {/* Chat History Area */}
      <div ref={historyRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {messages.length === 0 ? (
          <p className="mt-16 text-center text-slate-400">
            Upload a document above, then ask a question about it here!
          </p>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`animate-fade-in-up flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "user" ? (
                <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-3 text-sm text-white wrap-anywhere">
                  {msg.content}
                </p>
              ) : (
                <div className="glass-panel-solid markdown-body max-w-[90%] rounded-2xl rounded-bl-sm px-4 py-3 wrap-anywhere sm:max-w-[80%]">
                  {msg.content ? (
                    // Images are blocked: a malicious document could use one to send data to another site
                    <Markdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]}>
                      {msg.content}
                    </Markdown>
                  ) : (
                    <span className="animate-pulse text-slate-400">Thinking...</span>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-indigo-500/15 p-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your uploaded documents..."
          aria-label="Your question"
          className="min-w-0 flex-1 rounded-lg border border-indigo-500/20 bg-slate-950/60 px-4 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
        >
          Send
        </button>
      </form>
    </section>
  );
}

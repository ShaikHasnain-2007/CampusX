"use client";

import { useState } from "react";
import { Send, Search, Shield, CheckCircle2, FileCode } from "lucide-react";
import MermaidDiagram from "@/components/MermaidDiagram";

interface QueryResponse {
  researcher: string;
  skeptic_audit: string;
  verified_answer: string;
  mermaid_diagram?: string | null;
  error?: string;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryResponse | null>(null);

  const apiUrl =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_API_URL || "") + "/api/query"
      : "/api/query";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });

      const data: QueryResponse = await res.json();

      if (!res.ok) {
        setResult({
          researcher: "",
          skeptic_audit: "",
          verified_answer: "",
          mermaid_diagram: null,
          error: data.error || `HTTP ${res.status}`,
        });
      } else {
        setResult(data);
      }
    } catch (err) {
      setResult({
        researcher: "",
        skeptic_audit: "",
        verified_answer: "",
        mermaid_diagram: null,
        error: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0c0f] text-[#e8e8ec]">
      {/* Background gradient */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 h-full w-full rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute -bottom-1/2 -right-1/2 h-full w-full rounded-full bg-violet-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#0c0c0f_70%)]" />
      </div>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-12 text-center">
          <h1 className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            CampusX
          </h1>
          <p className="mt-2 text-lg text-zinc-400">
            Engineering Copilot · 3-AI Consensus Engine · HackSRM Vibecraft
          </p>
        </header>

        {/* Input */}
        <form onSubmit={handleSubmit} className="mb-10">
          <div className="glass flex flex-col gap-4 p-6">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask any engineering question: architecture, algorithms, best practices, SRM AP curriculum..."
              className="min-h-[140px] w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-[#e8e8ec] placeholder-zinc-500 focus:border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              disabled={loading}
              rows={5}
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-4 font-semibold text-white transition-all hover:from-indigo-600 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Submit
                </>
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        {result?.error && (
          <div className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {result.error}
          </div>
        )}

        {/* Result Cards */}
        {result && !result.error && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-1">
              {/* Researcher */}
              <div className="glass-card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3">
                  <Search className="h-5 w-5 text-indigo-400" />
                  <h2 className="font-semibold text-indigo-300">Researcher</h2>
                </div>
                <div className="prose prose-invert max-w-none p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                    {result.researcher}
                  </p>
                </div>
              </div>

              {/* Skeptic Audit */}
              <div className="glass-card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3">
                  <Shield className="h-5 w-5 text-amber-400" />
                  <h2 className="font-semibold text-amber-300">Skeptic Audit</h2>
                </div>
                <div className="prose prose-invert max-w-none p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                    {result.skeptic_audit}
                  </p>
                </div>
              </div>

              {/* Verified Final Answer */}
              <div className="glass-card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <h2 className="font-semibold text-emerald-300">
                    Verified Final Answer
                  </h2>
                </div>
                <div className="prose prose-invert max-w-none p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                    {result.verified_answer}
                  </p>
                </div>
              </div>

              {/* Mermaid Diagram */}
              {result.mermaid_diagram && (
                <div className="glass-card overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3">
                    <FileCode className="h-5 w-5 text-violet-400" />
                    <h2 className="font-semibold text-violet-300">
                      Diagram
                    </h2>
                  </div>
                  <div className="bg-zinc-900/50 p-4">
                    <MermaidDiagram code={result.mermaid_diagram} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface MermaidDiagramProps {
  code: string;
  className?: string;
}

export default function MermaidDiagram({ code, className = "" }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code?.trim()) {
      setLoading(false);
      setSvg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const renderDiagram = async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "loose",
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true,
          },
        });

        if (cancelled) return;

        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const { svg: renderedSvg } = await mermaid.render(id, code.trim());
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render diagram");
          setSvg(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!code?.trim()) return null;

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center py-12 ${className}`}
        ref={containerRef}
      >
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400 ${className}`}
      >
        <p className="text-sm">Diagram error: {error}</p>
        <pre className="mt-2 max-h-40 overflow-auto text-xs opacity-80">{code}</pre>
      </div>
    );
  }

  if (!svg) return null;

  return (
    <div
      className={`overflow-auto rounded-lg p-4 ${className}`}
      ref={containerRef}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

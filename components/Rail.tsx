"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApiKey } from "@/lib/apiKey";

export default function Rail() {
  const path = usePathname();
  const key = useApiKey();
  const onRuns = path === "/" || path.startsWith("/runs");
  return (
    <header className="rail">
      <div className="rail-in">
        <Link href="/" className="brand">
          agent-bench <small>Mastra agent evals</small>
        </Link>
        <nav className="tabs" aria-label="Main">
          <Link href="/" aria-current={onRuns ? "page" : undefined}>
            Runs
          </Link>
          <Link href="/try" aria-current={path === "/try" ? "page" : undefined}>
            Try the agent
          </Link>
        </nav>
        <span className={`keychip ${key ? "ready" : ""}`} title="Your Gemini key stays in this browser">
          Key {key ? "ready" : "none"}
        </span>
        <a className="gh" href="https://github.com/abeni-al7/agent-bench">
          GitHub
        </a>
      </div>
    </header>
  );
}

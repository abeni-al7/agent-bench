import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "agent-bench: measure and improve a Mastra agent",
  description: "Benchmark agent variants on a labeled dataset, read the traces, learn rules from failures and check them on a held-out split.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Link href="/" className="brand">agent-bench</Link>
          <nav>
            <Link href="/">Runs</Link>
            <Link href="/try">Try the agent</Link>
            <a href="https://github.com/abeni-al7/agent-bench">GitHub</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

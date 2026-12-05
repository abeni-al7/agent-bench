import type { Metadata } from "next";
import Rail from "@/components/Rail";
import "./globals.css";

export const metadata: Metadata = {
  title: "agent-bench: measure and improve a Mastra agent",
  description:
    "Three agent variants judged on a held-out split, with every trace kept, rules learned from train failures, and a try page that runs on your own Gemini key.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Rail />
        <main>{children}</main>
      </body>
    </html>
  );
}

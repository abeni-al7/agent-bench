// Records a walkthrough video of agent-bench with Playwright.
// The key is set in sessionStorage off camera (never typed on screen); only its last 4 characters show.
// Usage: node --env-file=.env.local scripts/record-demo.mjs  ->  demo/*.webm (convert with ffmpeg)
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "https://agent-bench-abeni.vercel.app";
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("GEMINI_API_KEY missing in env");
const size = { width: 1440, height: 900 };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: size, recordVideo: { dir: "demo", size } });
const page = await context.newPage();
const pause = (ms = 1600) => page.waitForTimeout(ms);

async function caption(text) {
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)", zIndex: "99999",
        background: "#1f4d3a", color: "#f6f5ee", padding: "12px 22px", borderRadius: "3px",
        font: "600 20px Archivo, system-ui, sans-serif", maxWidth: "80vw", textAlign: "center", pointerEvents: "none",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}

async function go(path, text) {
  await page.goto(BASE + path);
  await page.waitForLoadState("networkidle");
  await pause(700);
  if (text) await caption(text);
}

// 1. The board
await go("/", "agent-bench: three variants of a Mastra agent, judged on 15 held-out tickets");
await pause(4000);
await caption("Each row of cells is every case: train on the left, held-out test on the right");
await pause(4500);
await caption("No tools: 93.3% test. With tools: 86.7% test at 4.4x the tokens");
await pause(4500);
await caption("Two rules learned from two train misses: 100% test, for about 60 more tokens");
await pause(4500);

// 2. A traced mistake
await page.locator('a.cell.miss[href="/runs/4#realtime-after-rls"]').click();
await page.waitForLoadState("networkidle");
await pause(600);
await caption("Every cell opens its trace: here the RLS hint from a tool misled the agent");
await page.locator("#realtime-after-rls").evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }));
await pause(5500);

// 3. Try it with your own key
await go("/try", "Try the best variant. No AI key on the server: you bring your own Gemini key");
await pause(3500);
await page.locator(".keybox").evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }));
await pause(2500);
await page.evaluate((k) => {
  sessionStorage.setItem("agent-bench:gemini-key", k);
  window.dispatchEvent(new Event("agent-bench:key"));
}, KEY);
await caption("The key goes from your browser to Google only");
await pause(2500);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
await page.getByRole("button", { name: "Charged twice in December" }).click();
await pause(1500);
await page.getByRole("button", { name: "Triage", exact: true }).click();
await caption("Same instructions, tools and schema as the bench, running in the browser");
await page.locator(".verdict").waitFor({ timeout: 90000 });
await pause(5000);
await go("/", "Live: agent-bench-abeni.vercel.app · Code: github.com/abeni-al7/agent-bench");
await pause(3500);

await context.close();
await browser.close();

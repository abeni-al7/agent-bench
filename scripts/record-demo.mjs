// Records a walkthrough video of agent-bench with Playwright.
// Usage: node scripts/record-demo.mjs  ->  demo/*.webm (convert with ffmpeg)
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "https://agent-bench-abeni.vercel.app";
const size = { width: 1440, height: 900 };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: size, recordVideo: { dir: "demo", size } });
const page = await context.newPage();
const pause = (ms = 1600) => page.waitForTimeout(ms);

/** On-screen caption so the viewer knows what each step shows. */
async function caption(text) {
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)", zIndex: "99999",
        background: "#7aa2ff", color: "#0b1020", padding: "12px 22px", borderRadius: "8px",
        font: "600 20px system-ui, sans-serif", boxShadow: "0 6px 24px rgba(0,0,0,.45)",
        maxWidth: "80vw", textAlign: "center", pointerEvents: "none",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}

async function go(path, text) {
  await page.goto(BASE + path);
  await page.waitForLoadState("networkidle");
  await pause(800);
  if (text) await caption(text);
}

async function scroll(total, step = 120, delay = 90) {
  for (let y = 0; y < total; y += step) {
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(delay);
  }
}

// 1. Runs dashboard
await go("/", "agent-bench: measure and improve a Mastra agent");
await pause(3000);
await caption("One support-triage agent, 30 labeled tickets: 15 train, 15 held-out test");
await pause(3500);
await caption("Each run changes one thing: tools on or off, or the instructions");
await pause(3500);
await scroll(420);
await caption("An analyst agent read only 2 train failures and wrote 2 general rules");
await pause(4000);
await caption("Held-out test accuracy: 93.3% to 100%, for about 60 more tokens per case");
await pause(4000);

// 2. Traces of the tools run
await go("/runs/4", "Run #4 added tools: 4.4x the tokens, and test accuracy went down");
await pause(4000);
await caption("Mistakes first: the trace shows the tool found an RLS error in a Realtime ticket");
await pause(4500);

// 3. Improved run
await go("/runs/6", "Run #6: same model, no tools, plus the learned rules: 30 of 30");
await pause(3500);
await page.getByRole("heading", { name: "Instructions" }).scrollIntoViewIfNeeded();
await pause(800);
await scroll(400);
await caption("The rules are added to the instructions and checked on cases they never saw");
await pause(4500);

// 4. Live agent
await go("/try", "Try it: the live page serves the variant with the best held-out score");
await pause(3000);
await page.getByRole("button", { name: "Triage", exact: true }).click();
await page.getByText(/tokens ·/).waitFor({ timeout: 60000 });
await pause(800);
await caption("Category, reason, tokens and latency for a new ticket");
await pause(4500);
await caption("Live: agent-bench-abeni.vercel.app · Code: github.com/abeni-al7/agent-bench");
await pause(3500);

await context.close();
await browser.close();

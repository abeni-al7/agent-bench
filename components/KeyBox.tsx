"use client";

import { Check, KeyRound } from "lucide-react";
import { useState } from "react";
import { forgetKey, isRemembered, looksLikeKey, saveKey, useApiKey } from "@/lib/apiKey";

export default function KeyBox({ inputRef }: { inputRef?: React.Ref<HTMLInputElement> }) {
  const key = useApiKey();
  const [draft, setDraft] = useState("");
  const [remember, setRemember] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (key) {
    return (
      <div className="keybox">
        <div className="keyset">
          <span className="ok">
            <Check size={16} aria-hidden /> Gemini key ready
          </span>
          <span className="muted">
            ends in <code>{key.slice(-4)}</code>, kept {isRemembered() ? "on this device" : "for this tab only"}
          </span>
          <button type="button" className="linkbtn" onClick={forgetKey}>
            Forget key
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="keybox"
      onSubmit={(e) => {
        e.preventDefault();
        if (!looksLikeKey(draft)) {
          setProblem("This does not look like a Gemini API key. Copy it again from Google AI Studio.");
          return;
        }
        setProblem(null);
        saveKey(draft, remember);
        setDraft("");
      }}
    >
      <label htmlFor="gemini-key">
        <KeyRound size={13} aria-hidden style={{ verticalAlign: "-2px", marginRight: 5 }} />
        Your Gemini API key
      </label>
      <p>
        agent-bench has no AI key of its own. Your key and your ticket go from this browser straight to Google, never
        to the agent-bench server. Get a free key at{" "}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
          Google AI Studio
        </a>
        .
      </p>
      <div className="keyrow">
        <input
          id="gemini-key"
          ref={inputRef}
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste your key"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn small" type="submit" disabled={!draft.trim()}>
          Use key
        </button>
      </div>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember on this device
      </label>
      {problem && <p className="miss small">{problem}</p>}
    </form>
  );
}

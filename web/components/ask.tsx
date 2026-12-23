"use client";

import { type FormEvent, useRef, useState } from "react";
import { type Citation, type Outcome, segments, sourceName } from "@/lib/answer";
import { parseEvents } from "@/lib/sse";
import { Icon, Message } from "./chrome";

type Source = { citation: Citation; number: number };

/**
 * Asks a question and shows the answer as it streams in. Model text is only
 * ever rendered as text. Citation chips open the source viewer, a modal dialog
 * that returns focus to the chip when it closes.
 */
export function Ask({ workspace, documents }: { workspace: string; documents: number }) {
  const [question, setQuestion] = useState("");
  const [streamed, setStreamed] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (busy || question.trim().length < 3) {
      setError("Ask a question of at least 3 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setStreamed("");
    setOutcome(null);
    try {
      const response = await fetch(`/api/workspaces/${workspace}/ask`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
        signal: AbortSignal.timeout(100_000), // covers the whole stream, not only the start
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        setError(body?.error?.message ?? "Whence could not answer just now. Try again in a minute.");
        return;
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const parsed = parseEvents(buffer + value);
        buffer = parsed.rest;
        for (const { event: name, data } of parsed.events) {
          if (name === "token") setStreamed((text) => text + (data as { text: string }).text);
          if (name === "done") setOutcome(data as Outcome);
          if (name === "error") setError((data as { message: string }).message);
          if (name === "done" || name === "error") finished = true;
        }
      }
      // A stream that ends without its last event is an unfinished answer.
      if (!finished) setError("The answer stopped before it finished. Do not rely on it, and try again.");
    } catch {
      setError("The connection dropped before the answer finished. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function open(citation: Citation, number: number) {
    setSource({ citation, number });
    viewer.current?.showModal();
  }

  return (
    <div className="ask-layout">
      <section aria-labelledby="ask-heading">
        <h2 id="ask-heading">Ask a question</h2>
        <form onSubmit={ask} className="stack">
          <div className="field">
            <label htmlFor="question">Your question</label>
            <textarea
              id="question"
              className="input"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={1000}
              aria-describedby="question-hint"
              required
            />
            <span id="question-hint" className="hint">
              Answers come only from the {documents === 1 ? "document" : `${documents} documents`} in this
              workspace.
            </span>
          </div>
          <button type="submit" className="button primary" aria-disabled={busy} disabled={busy}>
            {busy ? "Answering..." : "Ask"}
          </button>
        </form>
        <Message error={error} />
        <div aria-live="polite" aria-busy={busy}>
          {outcome ? (
            <Answer outcome={outcome} open={open} />
          ) : (
            streamed && <p className="answer">{streamed}</p>
          )}
        </div>
      </section>
      <dialog ref={viewer} className="viewer" aria-labelledby="viewer-heading" onClose={() => setSource(null)}>
        {source && (
          <>
            <div className="viewer-head">
              <h2 id="viewer-heading">{sourceName(source.citation, source.number)}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close source"
                onClick={() => viewer.current?.close()}
              >
                <Icon name="close" />
              </button>
            </div>
            <p className="passage">
              {source.citation.text || "This passage could not be loaded. Ask the question again to see it."}
            </p>
          </>
        )}
      </dialog>
    </div>
  );
}

function Answer({ outcome, open }: { outcome: Outcome; open: (citation: Citation, number: number) => void }) {
  if (!outcome.covered) {
    return (
      <div>
        <p className="answer">The documents do not cover this.</p>
        {outcome.closest.length > 0 && (
          <>
            <h3>Closest passages</h3>
            <ul className="list">
              {outcome.closest.map((citation, index) => (
                <li key={citation.passage_id}>
                  <button type="button" className="quiet" onClick={() => open(citation, index + 1)}>
                    {sourceName(citation, index + 1)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }
  return (
    <div>
      <p className="answer">
        {segments(outcome.answer, outcome.citations).map((part, index) =>
          part.kind === "text" ? (
            part.text
          ) : (
            <button
              key={index}
              type="button"
              className="cite"
              aria-label={sourceName(part.citation, part.number)}
              onClick={() => open(part.citation, part.number)}
            >
              {part.number}
            </button>
          ),
        )}
      </p>
      {!outcome.verified && (
        <p className="muted" role="status">
          Some sentences in this answer have no citation. Check them against the sources before relying on them.
        </p>
      )}
    </div>
  );
}

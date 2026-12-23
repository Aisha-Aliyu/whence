"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type Citation, type Outcome, segments, sourceName, sourcePlace } from "@/lib/answer";
import { parseEvents } from "@/lib/sse";
import { Message } from "./chrome";
import { Icon, Mark } from "./icon";

type Source = { citation: Citation; number: number };
type Turn = { id: number; question: string; text: string; outcome: Outcome | null; error: string; done: boolean };
type Open = (citation: Citation, number: number) => void;

/**
 * A conversation with the workspace's documents. Each question is answered on
 * its own, and its answer streams in under it. Model text is only ever
 * rendered as text. Citation chips open the source viewer, a modal dialog that
 * returns focus to the chip when it closes.
 */
export function Ask({ workspace, name, documents }: { workspace: string; name: string; documents: number }) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const latest = useRef<HTMLElement>(null);
  const nextId = useRef(0);

  // Bring each new question to the top of the view as its answer starts.
  useEffect(() => {
    latest.current?.scrollIntoView({ block: "start" });
  }, [turns.length]);

  function update(id: number, change: (turn: Turn) => Partial<Turn>) {
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change(turn) } : turn)));
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const text = question.trim();
    if (text.length < 3) {
      setError("Ask a question of at least 3 characters.");
      return;
    }
    const id = nextId.current++;
    setTurns((all) => [...all, { id, question: text, text: "", outcome: null, error: "", done: false }]);
    setQuestion("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/workspaces/${workspace}/ask`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text }),
        signal: AbortSignal.timeout(160_000), // covers the whole stream, not only the start
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        const message = body?.error?.message ?? "Whence could not answer just now. Try again in a minute.";
        update(id, () => ({ error: message }));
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
        for (const { event: kind, data } of parsed.events) {
          if (kind === "token") update(id, (turn) => ({ text: turn.text + (data as { text: string }).text }));
          if (kind === "done") update(id, () => ({ outcome: data as Outcome }));
          if (kind === "error") update(id, () => ({ error: (data as { message: string }).message }));
          if (kind === "done" || kind === "error") finished = true;
        }
      }
      // A stream that ends without its last event is an unfinished answer.
      if (!finished) {
        update(id, () => ({ error: "The answer stopped before it finished. Do not rely on it, and try again." }));
      }
    } catch {
      update(id, () => ({ error: "The connection dropped before the answer finished. Try again." }));
    } finally {
      update(id, () => ({ done: true }));
      setBusy(false);
    }
  }

  // Enter asks, Shift+Enter starts a new line.
  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function open(citation: Citation, number: number) {
    setSource({ citation, number });
    viewer.current?.showModal();
  }

  return (
    <div className={turns.length ? "conversation" : "conversation empty"}>
      {turns.length === 0 ? (
        <div className="welcome">
          <Mark size={40} />
          <h2>What do you want to know?</h2>
          <p>Ask in plain words. Every claim in the answer links to the passage it came from.</p>
        </div>
      ) : (
        <div className="thread">
          {turns.map((turn, index) => (
            <article
              key={turn.id}
              className="turn"
              ref={index === turns.length - 1 ? latest : undefined}
              aria-label={`Question ${index + 1}`}
            >
              <p className="question">{turn.question}</p>
              <div className="reply">
                <span className="reply-mark">
                  <Mark size={20} />
                </span>
                <div className="reply-body" aria-live="polite" aria-busy={!turn.done}>
                  <Reply turn={turn} open={open} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="composer-dock">
        <Message error={error} />
        <form onSubmit={ask} className="composer">
          <label htmlFor="question" className="visually-hidden">
            Your question
          </label>
          <textarea
            id="question"
            rows={1}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={keys}
            maxLength={1000}
            placeholder={`Ask about ${name}`}
            aria-describedby="question-hint"
            required
          />
          <button
            type="submit"
            className="send"
            aria-label={busy ? "Answering" : "Ask"}
            aria-disabled={busy}
            disabled={busy}
          >
            <Icon name="send" />
          </button>
        </form>
        <p id="question-hint" className="hint composer-note">
          Answers come only from the {documents === 1 ? "document" : `${documents} documents`} in this workspace, and
          each question is answered on its own.
        </p>
      </div>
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

function Reply({ turn, open }: { turn: Turn; open: Open }) {
  if (turn.outcome) return <Answer outcome={turn.outcome} open={open} />;
  return (
    <>
      {turn.text ? (
        <p className="answer">{turn.text}</p>
      ) : (
        !turn.error &&
        !turn.done && (
          <p className="thinking">
            <Icon name="search" />
            Searching the documents
          </p>
        )
      )}
      <Message error={turn.error} />
    </>
  );
}

function Answer({ outcome, open }: { outcome: Outcome; open: Open }) {
  if (!outcome.covered) {
    return (
      <>
        <p className="answer">The documents do not cover this.</p>
        {outcome.closest.length > 0 && (
          <>
            <p className="sources-label">Closest passages</p>
            <ul className="sources">
              {outcome.closest.map((citation, index) => (
                <li key={citation.passage_id}>
                  <button type="button" className="source" onClick={() => open(citation, index + 1)}>
                    {sourceName(citation, index + 1)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    );
  }
  const parts = segments(outcome.answer, outcome.citations);
  const cited = new Map<number, Citation>();
  for (const part of parts) if (part.kind !== "text") cited.set(part.number, part.citation);
  return (
    <>
      <p className="answer">
        {parts.map((part, index) =>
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
      {cited.size > 0 && (
        <ul className="sources" aria-label="Sources">
          {[...cited].map(([number, citation]) => (
            <li key={number}>
              <button
                type="button"
                className="source"
                aria-label={`Open ${sourceName(citation, number)}`}
                onClick={() => open(citation, number)}
              >
                <span className="source-number">{number}</span>
                <span>{sourcePlace(citation)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!outcome.verified && (
        <p className="muted" role="status">
          Some sentences in this answer have no citation. Check them against the sources before relying on them.
        </p>
      )}
    </>
  );
}

export type Citation = {
  label: string;
  passage_id: string;
  document_id: string;
  document: string;
  page: number | null;
  section: string | null;
  text: string;
};

export type Outcome = {
  answer: string;
  covered: boolean;
  verified: boolean;
  citations: Citation[];
  closest: Citation[];
};

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "cite"; number: number; citation: Citation };

/**
 * Splits an answer into plain text and citation chips. The text is rendered as
 * text, never as HTML. A label that points at no passage from the search is
 * dropped, so only citations the API checked reach the screen.
 */
export function segments(answer: string, citations: Citation[]): Segment[] {
  const byLabel = new Map(citations.map((citation) => [citation.label, citation]));
  const parts: Segment[] = [];
  let last = 0;
  for (const match of answer.matchAll(/\[P(\d+)\]/g)) {
    const before = answer.slice(last, match.index);
    if (before) parts.push({ kind: "text", text: before });
    const number = Number(match[1]); // [P01] is P1, as the API reads it
    const citation = byLabel.get(`P${number}`);
    if (citation) parts.push({ kind: "cite", number, citation });
    last = match.index + match[0].length;
  }
  if (last < answer.length) parts.push({ kind: "text", text: answer.slice(last) });
  return parts;
}

/** What a citation chip says to a screen reader, such as "Source 1, policy.pdf, page 4". */
export function sourcePlace(citation: Citation): string {
  const where = [citation.document];
  if (citation.page) where.push(`page ${citation.page}`);
  if (citation.section) where.push(citation.section);
  return where.join(", ");
}

export function sourceName(citation: Citation, number: number): string {
  return `Source ${number}, ${sourcePlace(citation)}`;
}

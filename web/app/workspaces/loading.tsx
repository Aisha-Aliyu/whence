/** A skeleton that matches the page it stands in for: a title and a list. Still, no shimmer. */
export default function Loading() {
  return (
    <main id="main" className="app-page" aria-busy="true" aria-label="Loading">
      <div className="skeleton line narrow" />
      <div className="skeleton block" />
      <p className="muted waking">
        Still loading? The server sleeps when nobody uses it, so the first visit can take up to a minute.
      </p>
    </main>
  );
}

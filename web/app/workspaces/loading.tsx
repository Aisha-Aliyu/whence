/** A skeleton that matches the page it stands in for: a title and a list. Still, no shimmer. */
export default function Loading() {
  return (
    <main id="main" className="page" aria-busy="true" aria-label="Loading">
      <div className="skeleton line narrow" />
      <div className="skeleton block" />
    </main>
  );
}

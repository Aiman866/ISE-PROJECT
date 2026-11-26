// S29: skeleton placeholder shown while a page loads (replaces the plain "Loading…" text).
// Purely visual; the shimmer is turned off for users who prefer reduced motion.
export default function Loading({ rows = 3, inline = false }) {
  return (
    <div className={inline ? 'skeleton-page' : 'page skeleton-page'} role="status" aria-label="Loading">
      <div className="skeleton skeleton-title" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton skeleton-card" />
      ))}
    </div>
  );
}

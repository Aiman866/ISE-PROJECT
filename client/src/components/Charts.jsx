import { useState } from 'react';

// S30 (PRD D-31): small, dependency-free charts for the admin overview. Single series each
// (brand hue; the title names it, so no legend), values in text colours, recessive baseline,
// hover tooltip per mark. The exact numbers are also in the stat grids below (table view).

// Horizontal bars for a few categories: "how many of each".
export function BarList({ title, items, format = (n) => n.toLocaleString() }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <figure className="chart card">
      <figcaption>{title}</figcaption>
      <ul className="bar-list">
        {items.map((item) => (
          <li key={item.label} title={`${item.label}: ${format(item.value)}`}>
            <span className="bar-label">{item.label}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
            <span className="bar-value">{format(item.value)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

// Columns over days: "sign-ups per day". Tooltip on hover/focus shows the day and count.
export function ColumnChart({ title, points }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...points.map((p) => p.n));
  const total = points.reduce((s, p) => s + p.n, 0);
  const W = 100 / points.length;
  const label = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
  const shown = hover === null ? null : points[hover];

  return (
    <figure className="chart card">
      <figcaption>
        {title}
        <span className="chart-total">{shown ? `${label(shown.day)}: ${shown.n}` : `${total} in total`}</span>
      </figcaption>
      <svg className="column-chart" viewBox="0 0 100 50" preserveAspectRatio="none" role="img" aria-label={`${title}: ${total} in total`}>
        <line x1="0" y1="49.5" x2="100" y2="49.5" className="chart-baseline" />
        {points.map((p, i) => {
          const h = (p.n / max) * 44;
          return (
            <g key={p.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={i * W} y="0" width={W} height="50" className="chart-hit" />
              <rect
                x={i * W + W * 0.2}
                y={49 - h}
                width={W * 0.6}
                height={Math.max(h, p.n > 0 ? 1 : 0)}
                rx="0.8"
                className={hover === i ? 'chart-col active' : 'chart-col'}
              >
                <title>{`${label(p.day)}: ${p.n}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <div className="chart-axis">
        <span>{label(points[0].day)}</span>
        <span>{label(points[points.length - 1].day)}</span>
      </div>
    </figure>
  );
}

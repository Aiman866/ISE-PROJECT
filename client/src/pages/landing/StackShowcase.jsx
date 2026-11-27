import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Sticky card stack: each panel pins under the nav and the next one slides up over it, while the
// covered panel shrinks and dims. Plain CSS sticky + one rAF scroll handler writing a CSS variable
// (no library, no state per frame). Content describes features the product really has.
const PANELS = [
  {
    kicker: 'Matches',
    title: 'See exactly why you match.',
    text: 'Every Match Score opens into its parts — interests, free time, study habits — so you know what you share before you say hello.',
    img: '/landing/students-laptop.jpg',
    alt: 'Students working together on a laptop',
    points: ['Friends, study partners, roommates', 'Score explained field by field'],
  },
  {
    kicker: 'Rooms',
    title: 'A flat that fits — and flatmates who do too.',
    text: 'Every listing shows how well you match the person who posted it. Filter by rent, area, amenities and girls- or boys-only.',
    img: '/landing/living-room.jpg',
    alt: 'A bright shared living room',
    points: ['Match Score on every listing', 'Saved searches alert you in the app'],
  },
  {
    kicker: 'Rides',
    title: 'Rides that really happened, ratings you can trust.',
    text: 'Both people confirm the ride after departure, and only completed rides can be rated. Repeat your weekly commute in one step.',
    img: '/landing/carpool.jpg',
    alt: 'Two students sharing a car ride',
    points: ['Seats held safely, never double-booked', 'Contact shared only after acceptance'],
  },
  {
    kicker: 'Bills',
    title: 'Who owes whom, settled in one look.',
    text: 'Split groceries, rent or internet with your connections and see one net amount per person. A record only — no money moves here.',
    img: '/landing/collaborate.jpg',
    alt: 'Students around a table sharing costs',
    points: ['Equal or custom splits', 'Settle-up per person'],
  },
];

function useStackCover(listRef) {
  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const cards = [...list.querySelectorAll('.lp-stack-card')];
    let ticking = false;
    const compute = () => {
      ticking = false;
      const vh = window.innerHeight;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        let p = 0;
        if (next) {
          const pin = card.getBoundingClientRect().top;
          const top = next.getBoundingClientRect().top;
          // 0 while the next card is still below the screen, 1 once it fully covers this one.
          p = Math.min(1, Math.max(0, (vh - top) / Math.max(1, vh - pin)));
        }
        card.style.setProperty('--cover', p.toFixed(3));
      });
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(compute);
    };
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [listRef]);
}

export default function StackShowcase() {
  const listRef = useRef(null);
  useStackCover(listRef);

  return (
    <section className="lp-section lp-stack" aria-label="What you can do">
      <div className="lp-head lp-reveal">
        <span className="lp-kicker">One platform, four jobs</span>
        <h2>Everything student life needs, stacked in one place.</h2>
      </div>
      <ol ref={listRef} className="lp-stack-list">
        {PANELS.map((p, i) => (
          <li key={p.kicker} className="lp-stack-card" style={{ '--i': i }}>
            <div className="lp-stack-inner">
              <img src={p.img} alt={p.alt} loading="lazy" />
              <div className="lp-stack-copy">
                <span className="lp-stack-n">
                  {String(i + 1).padStart(2, '0')} / {String(PANELS.length).padStart(2, '0')} · {p.kicker}
                </span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <ul>
                  {p.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                {i === PANELS.length - 1 && (
                  <Link className="button lp-btn-lg" to="/register">
                    Create free account →
                  </Link>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

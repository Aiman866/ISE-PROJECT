import { useEffect, useRef } from 'react';

// Opening journey (S23 loops 7–8): one pinned stage that plays the intro and then *becomes* the hero.
// On load, students walk in from the left and their messages pop up (time-based, like a car driving
// into frame). Scrolling then scrubs the scene: the title lifts, matched pairs are linked, the rest
// fade, a phone rises, the camera zooms into its screen and the screen opens into the hero (passed in
// as children), which stays pinned while its 3D preview turns and splits into layers. As the next
// section slides over it, the hero recedes into a card. Original CSS/SVG art, no video, no library.
// All names and scores are illustrative UI examples, not real users.
const STUDENTS = [
  { initials: 'ZA', name: 'Zara', campus: 'FAST', color: '#2dd4bf', x: 12, y: 56, msg: 'Anyone going to FAST at 8?' },
  { initials: 'DA', name: 'Daniyal', campus: 'FAST', color: '#38bdf8', x: 28, y: 80, msg: 'Same route — I have a seat!' },
  { initials: 'HI', name: 'Hira', campus: 'NUST', color: '#a78bfa', x: 45, y: 52, msg: 'Need a roommate near H-12 🏠' },
  { initials: 'ME', name: 'Mehak', campus: 'NUST', color: '#f472b6', x: 60, y: 79, msg: 'Me too! Budget 25k?' },
  { initials: 'SA', name: 'Sana', campus: 'COMSATS', color: '#fbbf24', x: 76, y: 55, msg: 'Study group for OOP?' },
  { initials: 'AL', name: 'Ali', campus: 'COMSATS', color: '#4ade80', x: 89, y: 80, msg: 'Count me in 📚' },
];
// Pairs that get linked on scroll, with an example score label.
const LINKS = [
  { a: 0, b: 1, label: 'Ride · 86%' },
  { a: 2, b: 3, label: 'Roommate · 91%' },
  { a: 4, b: 5, label: 'Study · 88%' },
];
const HERO_PAIR = [2, 3];

// Scroll timeline (0 → 1 across the pinned section; the last part overlaps the next section):
// 0.00–0.07 title lifts · 0.05–0.17 links draw · 0.12–0.20 others fade · 0.17–0.27 phone rises
// 0.27–0.40 zoom into the screen · 0.33–0.43 the screen opens into the hero · 0.34–0.46 preview turns in
// 0.50–0.60 preview splits into 3D layers · 0.62–0.72 layers close again · then hold until the next
// section arrives; "recede" is measured from the next section's position, not from p.
const WINDOWS = {
  title: [0, 0.07],
  links: [0.05, 0.17],
  dim: [0.12, 0.2],
  phone: [0.17, 0.27],
  zoom: [0.27, 0.4],
  open: [0.33, 0.43],
  heroin: [0.34, 0.46],
};
const SPLIT_OUT = [0.5, 0.6];
const SPLIT_IN = [0.62, 0.72];
// The hero headline replays its entrance whenever the screen opens again.
const LIVE_ON = 0.3;
const LIVE_OFF = 0.1;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const windowed = (p, [from, to]) => clamp01((p - from) / (to - from));

export default function IntroScene({ children }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el?.querySelector('.lp-hero')?.classList.add('live');
      return undefined;
    }
    const stage = el.querySelector('.lp-intro-stage');
    const hero = el.querySelector('.lp-hero');
    let ticking = false;
    const compute = () => {
      ticking = false;
      const rect = el.getBoundingClientRect();
      const total = rect.height - stage.offsetHeight;
      if (total <= 0) return;
      const p = clamp01(-rect.top / total);
      const set = (name, v) => el.style.setProperty(`--${name}`, v.toFixed(4));
      set('p', p);
      for (const [name, range] of Object.entries(WINDOWS)) set(name, windowed(p, range));
      set('ex', windowed(p, SPLIT_OUT) - windowed(p, SPLIT_IN));
      // Recede while the next section slides up over the pinned hero.
      const next = el.nextElementSibling;
      const stageTop = stage.getBoundingClientRect().top;
      const vh = window.innerHeight;
      const recede = next ? clamp01((vh - next.getBoundingClientRect().top) / Math.max(1, vh - stageTop)) : 0;
      set('recede', recede);
      const open = windowed(p, WINDOWS.open);
      if (hero && open > LIVE_ON) hero.classList.add('live');
      else if (hero && open < LIVE_OFF) hero.classList.remove('live');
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
  }, []);

  const matched = new Set(HERO_PAIR);

  return (
    <section ref={sectionRef} className="lp-intro" aria-label="Introduction">
      <div className="lp-intro-stage">
        <img className="lp-intro-bg" src="/landing/nust-campus.jpg" alt="" aria-hidden="true" />
        <div className="lp-intro-shade" aria-hidden="true" />

        <div className="lp-intro-title">
          <span className="lp-intro-kicker">Islamabad · NUST · FAST · COMSATS</span>
          <h2>
            Three campuses. One city.
            <br />
            <span className="lp-gradient-text">Too many strangers.</span>
          </h2>
        </div>

        <svg className="lp-intro-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {LINKS.map(({ a, b }) => (
            <line
              key={`${a}-${b}`}
              x1={STUDENTS[a].x}
              y1={STUDENTS[a].y}
              x2={STUDENTS[b].x}
              y2={STUDENTS[b].y}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {LINKS.map(({ a, b, label }) => (
          <span
            key={label}
            className="lp-intro-score"
            aria-hidden="true"
            style={{ left: `${(STUDENTS[a].x + STUDENTS[b].x) / 2}%`, top: `${(STUDENTS[a].y + STUDENTS[b].y) / 2}%` }}
          >
            {label}
          </span>
        ))}

        <ul className="lp-intro-people" aria-hidden="true">
          {STUDENTS.map((s, i) => (
            <li
              key={s.initials}
              className={`lp-intro-person${matched.has(i) ? ' keep' : ''}${s.x > 70 ? ' right' : ''}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, '--c': s.color, '--i': i }}
            >
              <span className="lp-intro-walk">
                <span className="lp-intro-bubble">{s.msg}</span>
                <span className="lp-intro-head">{s.initials}</span>
                <span className="lp-intro-body" />
                <span className="lp-intro-tag">
                  {s.name} · {s.campus}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="lp-intro-phone" aria-hidden="true">
          <div className="lp-intro-screen">
            <span className="lp-intro-notch" />
            <span className="lp-intro-app">Matches · Roommates</span>
            <span className="lp-intro-ring">91%</span>
            <strong>Hira &amp; Mehak</strong>
            <span>NUST · same budget · both early risers</span>
            <span className="lp-intro-ok">✓ Request accepted · contact shared</span>
          </div>
        </div>

        <p className="lp-intro-hint" aria-hidden="true">
          Scroll to meet the right ones <span>↓</span>
        </p>

        <div className="lp-journey-hero">{children}</div>
      </div>
    </section>
  );
}

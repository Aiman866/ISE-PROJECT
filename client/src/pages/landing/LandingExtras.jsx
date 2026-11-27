import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import Icon from '../../components/Icon.jsx';

// S23 revise loop 3 (HD-48): engagement and marketing sections for the landing page.
// Honest marketing only — no fake deadlines, scarcity, user counts or testimonials. Every number
// shown is true for this project (test counts from evidence/test-runs, criteria from the PRD).
// Static: no API calls (AGENTS.md §6); no new library (§11); motion respects reduced motion.

// True once the element has been on screen (used for counters and the setup timer).
export function useInView(ref, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (!('IntersectionObserver' in window)) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---- 1. Announcement bar ------------------------------------------------------------------------
export function AnnouncementBar() {
  return (
    <div className="lp-announce" role="region" aria-label="Announcement">
      <span className="lp-announce-new">New</span>
      <span>
        Suggested <strong>roommate groups of three</strong>
        <span className="lp-announce-long"> — find a flat where every pair gets on.</span>
      </span>
      <Link to="/register" className="lp-announce-link">
        Try it free →
      </Link>
    </div>
  );
}

// ---- 2. Rotating word ---------------------------------------------------------------------------
const ROTATING = ['roommate', 'study partner', 'ride to campus', 'best friend', 'flat in H-12'];
export function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % ROTATING.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <p className="lp-rotator">
      Looking for a{' '}
      <span className="lp-rotator-word" key={i}>
        {ROTATING[i]}
      </span>
      <span className="lp-caret" aria-hidden="true" />
    </p>
  );
}

// ---- 3. "What do you need today?" ---------------------------------------------------------------
const NEEDS = [
  {
    key: 'room',
    icon: 'home',
    label: 'A room',
    title: 'Find a room with people you will actually get on with',
    steps: ['Filter by budget, area and amenities', 'Listings ordered by roommate compatibility', 'Send a request — contact shared only if they accept'],
    demo: [
      ['PKR 12,000 · H-12', 'Wi-Fi · AC · Girls only', '90%'],
      ['PKR 15,000 · H-12', 'Furnished · Gas', '85%'],
    ],
  },
  {
    key: 'ride',
    icon: 'car',
    label: 'A ride',
    title: 'Get to campus with a verified student',
    steps: ['Search by destination and day', 'Request a seat; the owner accepts', 'Repeat your daily commute in one step'],
    demo: [
      ['G-13 → FAST', 'Mon–Fri · 8:00 · 2 seats', '★ 4.6'],
      ['H-12 → NUST', 'Tomorrow · 7:45 · 1 seat', 'New'],
    ],
  },
  {
    key: 'study',
    icon: 'book',
    label: 'Study partner',
    title: 'Study with someone who learns like you',
    steps: ['Matched on study habits, free time, degree and semester', 'See exactly why you match', 'Connect and plan your first session'],
    demo: [
      ['Usman · NUST', 'Pair study · same semester', '100%'],
      ['Mariam · FAST', 'Free Mon & Wed evenings', '85%'],
    ],
  },
  {
    key: 'friends',
    icon: 'users',
    label: 'Friends',
    title: 'Meet people who share your interests',
    steps: ['Pick your interests and free time', 'See ranked matches with the reasons', 'Say hi once you both accept'],
    demo: [
      ['Daniyal · FAST', 'Coding · Cricket · Music', '86%'],
      ['Hira · NUST', 'Coding · Hiking', '70%'],
    ],
  },
  {
    key: 'bills',
    icon: 'wallet',
    label: 'Split a bill',
    title: 'Never argue about who owes what',
    steps: ['Record rent, groceries or utilities', 'Split equally or by amount', 'See per person who still owes you'],
    demo: [
      ['Ali', 'owes you across 3 bills', '+1,500'],
      ['Sara', 'you owe for groceries', '−750'],
    ],
  },
];

export function NeedPicker() {
  const [active, setActive] = useState(NEEDS[0].key);
  const need = NEEDS.find((n) => n.key === active);
  return (
    <section id="need" className="lp-section">
      <div className="lp-head lp-reveal">
        <span className="lp-kicker">Start with what you need</span>
        <h2>What are you looking for today?</h2>
      </div>
      <div className="lp-need lp-reveal">
        <div className="lp-need-tabs" role="tablist" aria-label="What do you need">
          {NEEDS.map((n) => (
            <button key={n.key} type="button" role="tab" aria-selected={n.key === active} className={n.key === active ? 'on' : ''} onClick={() => setActive(n.key)}>
              <Icon name={n.icon} size={16} /> {n.label}
            </button>
          ))}
        </div>
        <div className="lp-need-panel" key={need.key}>
          <div>
            <h3>{need.title}</h3>
            <ol>
              {need.steps.map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <Link to="/register" className="button lp-btn-lg">
              Get started — it&apos;s free <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="lp-need-demo" aria-hidden="true">
            <span className="lp-demo-tag">Example</span>
            {need.demo.map(([a, b, c]) => (
              <div key={a} className="lp-demo-row">
                <span className="lp-ui-av">
                  <Icon name={need.icon} size={14} />
                </span>
                <span>
                  <b>{a}</b>
                  <small>{b}</small>
                </span>
                <strong>{c}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---- 4. Comparison --------------------------------------------------------------------------------
const COMPARE = [
  ['Everyone is a verified student', false, true],
  ['Your phone number stays private until you agree', false, true],
  ['Matches ranked by real compatibility', false, true],
  ['Rides confirmed by both people before rating', false, true],
  ['Who-owes-whom tracked per person', false, true],
  ['Block and anonymous report in one tap', 'partly', true],
  ['Free for students', true, true],
];
export function Comparison() {
  return (
    <section className="lp-section">
      <div className="lp-head lp-reveal">
        <span className="lp-kicker">Why switch</span>
        <h2>Group chats vs. Verified Student Platform</h2>
      </div>
      <div className="lp-compare lp-reveal" role="table" aria-label="Comparison">
        <div className="lp-compare-row head" role="row">
          <span role="columnheader">What you get</span>
          <span role="columnheader">Open group chats</span>
          <span role="columnheader" className="us">
            <Icon name="shield" size={15} /> Our platform
          </span>
        </div>
        {COMPARE.map(([what, them, us]) => (
          <div key={what} className="lp-compare-row" role="row">
            <span role="cell">{what}</span>
            <span role="cell" className={them === true ? 'yes' : them === 'partly' ? 'part' : 'no'}>
              {them === true ? <Icon name="check" size={16} /> : them === 'partly' ? 'Partly' : <Icon name="close" size={16} />}
            </span>
            <span role="cell" className="us yes">
              {us && <Icon name="check" size={16} />}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---- 5. A day on campus ---------------------------------------------------------------------------
const DAY = [
  ['08:00', 'car', 'Ride to campus', 'Your repeating ride from G-13 picks up two verified students.'],
  ['10:30', 'bell', 'A match says yes', 'Your study-partner request is accepted — now you can see their number.'],
  ['13:00', 'book', 'Study session', 'You and your 100 % study partner revise for the quiz together.'],
  ['18:00', 'home', 'Flat viewing', 'A girls-only room in H-12 matches your saved search — you go and see it.'],
  ['21:00', 'wallet', 'Split dinner', 'Pizza for four, split equally; everyone sees what they owe.'],
];
export function DayOnCampus() {
  return (
    <section className="lp-section lp-day">
      <div className="lp-head lp-reveal">
        <span className="lp-kicker">A day with the platform</span>
        <h2>One day, five small wins.</h2>
      </div>
      <ol className="lp-timeline">
        {DAY.map(([time, icon, title, text], i) => (
          <li key={time} className="lp-reveal" style={{ '--delay': `${i * 0.08}s` }}>
            <span className="lp-time">{time}</span>
            <span className="lp-time-dot">
              <Icon name={icon} size={16} />
            </span>
            <div className="lp-time-card">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- 6. 3D rotating feature ring --------------------------------------------------------------------
const RING = [
  ['users', 'Match Score', 'Exact, explainable'],
  ['home', 'Rooms', 'Amenities & best fit'],
  ['car', 'Rides', 'Confirmed & rated'],
  ['wallet', 'Bills', 'Settle up per person'],
  ['shield', 'Safety', 'Block & report'],
  ['bell', 'Alerts', 'Saved searches'],
  ['cap', 'Verified', 'University email only'],
  ['user', 'Groups of three', 'Every pair gets on'],
];
export function FeatureRing() {
  return (
    <section className="lp-section lp-ring-section" aria-label="All features">
      <div className="lp-head lp-reveal center">
        <span className="lp-kicker">Everything in one place</span>
        <h2>Eight reasons students stay.</h2>
      </div>
      <div className="lp-ring-stage" aria-hidden="true">
        <div className="lp-ring3d" style={{ '--n': RING.length }}>
          {RING.map(([icon, title, sub], i) => (
            <div key={title} className="lp-ring-card" style={{ '--i': i }}>
              <span className="lp-step-icon">
                <Icon name={icon} size={20} />
              </span>
              <b>{title}</b>
              <small>{sub}</small>
            </div>
          ))}
        </div>
      </div>
      <ul className="lp-ring-list">
        {RING.map(([, title, sub]) => (
          <li key={title}>
            {title} — {sub}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---- 7. Built like real software (true numbers, count-up) ---------------------------------------------
function Counter({ to, suffix = '', run }) {
  const [value, setValue] = useState(run && reducedMotion() ? to : 0);
  useEffect(() => {
    if (!run) return undefined;
    if (reducedMotion()) {
      setValue(to);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1400);
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return (
    <>
      {value}
      {suffix}
    </>
  );
}

const STATS = [
  [368, '', 'automated tests passing'],
  [50, '/50', 'PRD acceptance criteria tested'],
  [9, '', 'modules, one clear owner each'],
  [0, '', 'scores stored — always computed fresh'],
];
export function UnderTheHood() {
  const ref = useRef(null);
  const run = useInView(ref);
  return (
    <section id="tech" className="lp-section" ref={ref}>
      <div className="lp-head lp-reveal">
        <span className="lp-kicker">Built like real software</span>
        <h2>Engineered, tested and private by design.</h2>
        <p className="lp-lead">Made through a disciplined, slice-by-slice process: every feature planned, tested and reviewed before it shipped.</p>
      </div>
      <div className="lp-stats lp-reveal">
        {STATS.map(([to, suffix, label]) => (
          <div key={label} className="lp-stat">
            <b>
              <Counter to={to} suffix={suffix} run={run} />
            </b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="lp-hood lp-reveal">
        <div className="lp-formula">
          <span className="lp-kicker">The Match Score</span>
          <code>
            Score = Σ(w<sub>i</sub> · m<sub>i</sub>) / Σw<sub>i</sub> × 100
          </code>
          <p>Exact fractions, rounded half-up, the same for both students — and you can open every score to see its parts.</p>
        </div>
        <ul className="lp-hood-list">
          <li>
            <Icon name="lock" size={16} /> Contact details decided in one place, checked on every request
          </li>
          <li>
            <Icon name="shield" size={16} /> Last-seat races and duplicate requests blocked by the database itself
          </li>
          <li>
            <Icon name="clock" size={16} /> Ride deadlines (48 h, 24 h, 7 days) tested to the millisecond
          </li>
          <li>
            <Icon name="check" size={16} /> Works on a 360 px phone and a laptop
          </li>
        </ul>
      </div>
    </section>
  );
}

// ---- 9. Setup timer (honest: shows how quick setup is, not a deadline) ----------------------------------
const SETUP_SECONDS = 120;
export function SetupTimer() {
  const ref = useRef(null);
  const run = useInView(ref, 0.5);
  const [left, setLeft] = useState(SETUP_SECONDS);
  useEffect(() => {
    if (!run) return undefined;
    if (reducedMotion()) {
      setLeft(0);
      return undefined;
    }
    // A sped-up demo: two minutes of setup shown in about eight seconds.
    const t = setInterval(() => setLeft((s) => (s <= 0 ? 0 : s - 1)), 66);
    return () => clearInterval(t);
  }, [run]);
  const steps = [
    ['Verify email', 120, 90],
    ['Build profile', 90, 20],
    ['See matches', 20, 0],
  ];
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <div className="lp-timer" ref={ref}>
      <div className="lp-timer-ring" style={{ '--p': 1 - left / SETUP_SECONDS }}>
        <b>
          {mm}:{ss}
        </b>
        <small>{left === 0 ? 'Done!' : 'to set up'}</small>
      </div>
      <ul>
        {steps.map(([label, from, to]) => (
          <li key={label} className={left <= to ? 'done' : left <= from ? 'now' : ''}>
            <Icon name={left <= to ? 'check' : 'clock'} size={14} /> {label}
          </li>
        ))}
      </ul>
      <p className="lp-timer-note">Sped-up example of a typical sign-up.</p>
    </div>
  );
}

// ---- 10. Floating call to action (appears after the hero) ------------------------------------------------
export function FloatingCta() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.9 && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 500);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className={`lp-fab${show ? ' show' : ''}`} aria-hidden={!show}>
      <span>
        <b>Free for verified students</b>
        <small>COMSATS · FAST · NUST</small>
      </span>
      <Link to="/register" className="button lp-btn-sm" tabIndex={show ? 0 : -1}>
        Join now →
      </Link>
    </div>
  );
}

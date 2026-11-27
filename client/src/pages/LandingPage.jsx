import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { CAMPUSES, PHOTO_CREDITS } from '../components/campuses.js';
import Icon from '../components/Icon.jsx';
import {
  AnnouncementBar,
  Comparison,
  DayOnCampus,
  FeatureRing,
  FloatingCta,
  NeedPicker,
  RotatingWord,
  SetupTimer,
  UnderTheHood,
} from './landing/LandingExtras.jsx';
import LineField from './landing/LineField.jsx';
import StackShowcase from './landing/StackShowcase.jsx';
import IntroScene from './landing/IntroScene.jsx';
import CampusRail from './landing/CampusRail.jsx';

// S23 (PRD D-25), revise loop 1: a professional landing page for signed-out visitors.
// Static content only — no API calls, no live numbers (a public stats endpoint would be a new
// public route, AGENTS.md §6). Every claim matches what the product does (PRD v1.9).
// 3D effects are plain CSS (perspective/transforms) — no extra library (AGENTS.md §11).
// Photos: Unsplash License, stored in /public/landing, credited in the footer.

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'campuses', label: 'Campuses' },
  { id: 'about', label: 'About' },
  { id: 'features', label: 'Features' },
  { id: 'how', label: 'How it works' },
  { id: 'safety', label: 'Safety' },
  { id: 'faq', label: 'FAQ' },
];

const FEATURES = [
  { icon: 'users', title: 'Compatibility matching', text: 'Friends, study partners and roommates ranked by an exact Match Score — and you can see why.', preview: 'bars', wide: true },
  { icon: 'home', title: 'Rooms & flatmates', text: 'Filter by budget, area and amenities; listings ordered by how well you would live together.', preview: 'room' },
  { icon: 'car', title: 'Shared rides', text: 'Offer or join rides to campus, repeat your daily commute, and rate rides that really happened.', preview: 'ride' },
  { icon: 'wallet', title: 'Split bills', text: 'Record shared costs and see, person by person, who still owes what.', preview: 'bills' },
  { icon: 'shield', title: 'Safety built in', text: 'Verified emails, contact only after acceptance, block and anonymous reports.', preview: 'shield' },
  { icon: 'bell', title: 'Smart alerts', text: 'Save a search and get told in the app when a matching room or ride appears.', preview: 'alert', wide: true },
  { icon: 'users', title: 'Flat for three?', text: 'Get suggested roommate groups where every pair gets on — not just you.', preview: 'group' },
];

const STEPS = [
  { icon: 'mail', title: 'Verify', text: 'Sign up with your COMSATS, FAST or NUST email and enter the one-time code.' },
  { icon: 'user', title: 'Build your profile', text: 'Interests, study habits, free time and roommate preferences — only what you choose.' },
  { icon: 'users', title: 'Match & connect', text: 'Send a request; phone numbers appear only when both of you accept.' },
];

const PROMISES = [
  ['Verified students only', 'Every account is checked with an official university email and a one-time code.'],
  ['Your number stays private', 'Contact details are shared only after both students accept a request or a ride seat.'],
  ['Your email is never shown', 'Other students never see your university email address.'],
  ['Block in one tap', 'Blocking hides you from each other everywhere, at once.'],
  ['Anonymous reports', 'An admin reviews every report; the reported student never learns who reported.'],
  ['No money handled', 'Bills are records between you — no payments go through the platform.'],
];

const FAQ = [
  ['Who can join?', 'Students of COMSATS, FAST and NUST (Islamabad campuses) with an official university email address.'],
  ['How is the Match Score calculated?', 'From the fields that matter for each category — interests and free time for friends, study habits for study partners, budget, area, tidiness, sleep and smoking for roommates. Open “Why this match?” on any result to see each part.'],
  ['When do other students see my phone number?', 'Only after you both accept a connection request, or after a ride owner accepts your seat. It disappears again if the connection is removed or the seat is cancelled.'],
  ['Does the platform take payments?', 'No. Shared bills are a record of who owes what; you settle up between yourselves.'],
  ['What if someone makes me uncomfortable?', 'Block them instantly and, if needed, send an anonymous report. An admin reviews it and can remove the account.'],
  ['Can I delete my account?', 'Yes, at any time from your profile. Your data is removed straight away; shared bills stay for the others, shown as “Deleted student”.'],
];


// Split reveal (playbook §4.3, CSS only): each word rises out of a mask with a stagger.
let splitIndex = 0;
function Split({ text, className = '' }) {
  return text.split(' ').map((word, i, all) => {
    const n = splitIndex++;
    // The space sits outside the clipped box, so the browser keeps it.
    return (
      <span key={`${word}-${n}`}>
        <span className="lp-split">
          <span className={className} style={{ '--n': n }}>
            {word}
          </span>
        </span>
        {i < all.length - 1 ? ' ' : ''}
      </span>
    );
  });
}

const HERO_OPEN_AT = 0.47; // matches the end of the "heroin" window in IntroScene
function scrollToId(id) {
  const intro = document.querySelector('.lp-intro');
  if (id === 'home' && intro) {
    const stage = intro.querySelector('.lp-intro-stage');
    const top = intro.getBoundingClientRect().top + window.scrollY;
    const motion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: motion ? top + (intro.offsetHeight - stage.offsetHeight) * HERO_OPEN_AT : top, behavior: 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// The announcement bar and nav stick together; their height (it changes when the bar wraps on
// phones) is published as --lp-top so pinned sections sit just below them.
function useTopBarHeight(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    const bar = root?.querySelector('.lp-topbar');
    if (!bar) return undefined;
    const set = () => root.style.setProperty('--lp-top', `${bar.offsetHeight}px`);
    set();
    if (!('ResizeObserver' in window)) return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [rootRef]);
}

// Reveal-on-scroll for elements with .lp-reveal (CSS only animates when motion is allowed).
function useReveal(rootRef) {
  useEffect(() => {
    const nodes = rootRef.current?.querySelectorAll('.lp-reveal') ?? [];
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [rootRef]);
}

// Scroll effects: a progress bar and parallax for elements with data-parallax="speed".
// One passive scroll listener, batched with requestAnimationFrame; nothing moves when the
// visitor prefers reduced motion.
function useScrollEffects(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const items = [...root.querySelectorAll('[data-parallax]')];
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      root.style.setProperty('--lp-progress', max > 0 ? String(window.scrollY / max) : '0');
      if (reduce) return;
      const vh = window.innerHeight;
      for (const el of items) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const offset = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
        el.style.setProperty('--py', `${offset.toFixed(1)}px`);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}

// Mouse-driven 3D tilt of the hero scene (CSS variables; disabled under reduced motion in CSS).
function onSceneMove(event) {
  const el = event.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--ry', `${((event.clientX - r.left) / r.width - 0.5) * 14}deg`);
  el.style.setProperty('--rx', `${((event.clientY - r.top) / r.height - 0.5) * -10}deg`);
}
function onSceneLeave(event) {
  event.currentTarget.style.setProperty('--ry', '-14deg');
  event.currentTarget.style.setProperty('--rx', '6deg');
}

function Preview({ kind }) {
  if (kind === 'bars')
    return (
      <div className="pv pv-bars" aria-hidden="true">
        {[
          ['Interests', 80],
          ['Free time', 100],
          ['Study habit', 60],
        ].map(([l, w]) => (
          <div key={l}>
            <span>{l}</span>
            <i style={{ '--w': `${w}%` }} />
          </div>
        ))}
        <b>86%</b>
      </div>
    );
  if (kind === 'room')
    return (
      <div className="pv pv-room" aria-hidden="true">
        <strong>PKR 12,000</strong>
        <small>H-12 · Wi-Fi · AC</small>
        <span className="pv-pill">90% match</span>
      </div>
    );
  if (kind === 'ride')
    return (
      <div className="pv pv-ride" aria-hidden="true">
        <span>G-13</span>
        <i />
        <span>FAST</span>
        <small>Mon–Fri · 8:00</small>
      </div>
    );
  if (kind === 'bills')
    return (
      <div className="pv pv-bills" aria-hidden="true">
        <div>
          <span>Ali</span>
          <b className="plus">+ 1,500</b>
        </div>
        <div>
          <span>Sara</span>
          <b className="minus">− 750</b>
        </div>
      </div>
    );
  if (kind === 'shield')
    return (
      <div className="pv pv-shield" aria-hidden="true">
        <Icon name="shield" size={44} />
      </div>
    );
  if (kind === 'group')
    return (
      <div className="pv pv-group" aria-hidden="true">
        <span>You</span>
        <span>FS</span>
        <span>HB</span>
        <b>75%</b>
        <small>weakest pair</small>
      </div>
    );
  return (
    <div className="pv pv-alert" aria-hidden="true">
      <Icon name="bell" size={16} />
      <span>New room in H-12 matches your saved search</span>
    </div>
  );
}

export default function LandingPage() {
  splitIndex = 0;
  const rootRef = useRef(null);
  useReveal(rootRef);
  useScrollEffects(rootRef);
  useTopBarHeight(rootRef);

  return (
    <div className="lp" ref={rootRef}>
      <div className="lp-progress" aria-hidden="true" />
      <div className="lp-topbar">
      <AnnouncementBar />
      <header className="lp-nav">
        <button type="button" className="lp-brand" onClick={() => scrollToId('home')}>
          <span className="brand-mark">
            <Icon name="shield" size={18} />
          </span>
          <span>Verified Student Platform</span>
        </button>
        <nav aria-label="Sections">
          {NAV.map((n) => (
            <button key={n.id} type="button" onClick={() => scrollToId(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="lp-nav-actions">
          <Link to="/login" className="lp-signin">
            Sign in
          </Link>
          <Link to="/register" className="button lp-btn-sm">
            Get started
          </Link>
        </div>
      </header>
      </div>

      {/* ---- Opening journey: intro scene that opens into the hero ------------------------------ */}
      <IntroScene>
      <section id="home" className="lp-hero">
        <div className="lp-aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="lp-grid-floor" aria-hidden="true" />
        <LineField />
        <p className="lp-linefield-hint" aria-hidden="true">✦ Move over the lines · click to send a ripple</p>

        <div className="lp-hero-copy">
          <span className="lp-eyebrow">
            <span className="lp-dot" /> For verified students in Islamabad
          </span>
          <h1 aria-label="Your campus life, matched and sorted.">
            <Split text="Your campus life," />
            <br />
            <Split text="matched and sorted." className="lp-gradient-text" />
          </h1>
          <RotatingWord />
          <p>
            Find compatible friends, study partners and roommates — then share rooms, rides and bills with students you can actually trust.
          </p>
          <div className="lp-cta">
            <Link to="/register" className="button lp-btn-lg">
              Create free account <span aria-hidden="true">→</span>
            </Link>
            <button type="button" className="lp-btn-ghost" onClick={() => scrollToId('how')}>
              See how it works
            </button>
          </div>
          <ul className="lp-ticks">
            <li>
              <Icon name="check" size={14} /> University email required
            </li>
            <li>
              <Icon name="check" size={14} /> Contact shared only on mutual accept
            </li>
          </ul>
        </div>

        <div className="lp-scene" onMouseMove={onSceneMove} onMouseLeave={onSceneLeave} aria-label="Preview of the platform">
          <div className="lp-stage">
            <div className="lp-laptop">
              <div className="lp-screen">
                <div className="lp-ui-top">
                  <span />
                  <span />
                  <span />
                  <em>Matches · Friends</em>
                </div>
                {[
                  ['DA', 'Daniyal A.', 'FAST · BSSE', 86],
                  ['HM', 'Hira M.', 'NUST · BSAI', 70],
                  ['ST', 'Sana T.', 'COMSATS · BSCS', 50],
                ].map(([i, n, m, s], k) => (
                  <div key={n} className="lp-ui-row" style={{ '--d': `${k * 0.12}s` }}>
                    <span className="lp-ui-av">{i}</span>
                    <span className="lp-ui-name">
                      <b>{n}</b>
                      <small>{m}</small>
                    </span>
                    <span className="lp-ui-bar">
                      <i style={{ '--w': `${s}%` }} />
                    </span>
                    <b className="lp-ui-score">{s}%</b>
                  </div>
                ))}
              </div>
              <div className="lp-base" />
            </div>

            <div className="lp-phone">
              <div className="lp-phone-notch" />
              <p className="lp-phone-hi">Hi, Zara</p>
              <div className="lp-ring">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="40" className="t" />
                  <circle cx="50" cy="50" r="40" className="v" />
                </svg>
                <b>82%</b>
              </div>
              <div className="lp-phone-card">
                <Icon name="car" size={13} /> H-12 → FAST · 8:00
              </div>
              <div className="lp-phone-card">
                <Icon name="wallet" size={13} /> You are owed PKR 1,500
              </div>
            </div>

            <div className="lp-float lp-float-1">
              <span className="lp-float-icon">
                <Icon name="check" size={14} />
              </span>
              Request accepted · contact shared
            </div>
            <div className="lp-float lp-float-2">
              <span className="lp-float-icon warm">
                <Icon name="home" size={14} />
              </span>
              Room in H-12 · 90% match
            </div>
          </div>
        </div>
      </section>
      </IntroScene>

      {/* ---- Campuses: pinned horizontal rail ----------------------------------------------------- */}
      <CampusRail />

      <div className="lp-marquee" aria-hidden="true">
        <div>
          {Array.from({ length: 2 }, (_, k) => (
            <span key={k}>
              COMSATS <i>✦</i> FAST <i>✦</i> NUST <i>✦</i> Friends <i>✦</i> Study partners <i>✦</i> Roommates <i>✦</i> Rooms <i>✦</i> Rides <i>✦</i> Bills <i>✦</i>
            </span>
          ))}
        </div>
      </div>

      <NeedPicker />

      {/* ---- About ------------------------------------------------------------------------------ */}
      <section id="about" className="lp-section lp-about">
        <div className="lp-collage lp-reveal">
          <img src="/landing/collaborate.jpg" alt="Students smiling around a laptop in a lecture hall" loading="lazy" className="lp-img-main" data-parallax="-0.06" />
          <img src="/landing/living-room.jpg" alt="Students viewing a shared flat" loading="lazy" className="lp-img-small" data-parallax="0.12" />
          <div className="lp-collage-badge">
            <Icon name="shield" size={16} /> Verified students only
          </div>
        </div>
        <div className="lp-reveal">
          <span className="lp-kicker">About the platform</span>
          <h2>Built to replace the chaos of random group chats.</h2>
          <p className="lp-lead">
            Students in Islamabad find roommates, ride partners and study groups through open WhatsApp and Facebook groups — with no way to know who is
            really a student, phone numbers shared with strangers, and no record of who paid. We built one trusted place instead.
          </p>
          <div className="lp-facts">
            <div>
              <b>3</b>
              <span>universities: COMSATS, FAST, NUST</span>
            </div>
            <div>
              <b>3</b>
              <span>ways to match: friends, study partners, roommates</span>
            </div>
            <div>
              <b>0</b>
              <span>phone numbers shared without both students agreeing</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Features --------------------------------------------------------------------------- */}
      <section id="features" className="lp-section">
        <div className="lp-head lp-reveal">
          <span className="lp-kicker">Features</span>
          <h2>Everything student life needs, in one place.</h2>
        </div>
        <div className="lp-bento">
          {FEATURES.map((f, i) => (
            <article key={f.title} className={`lp-tile lp-reveal${f.wide ? ' wide' : ''}`} style={{ '--delay': `${i * 0.06}s` }}>
              <Preview kind={f.preview} />
              <div className="lp-tile-text">
                <h3>
                  <Icon name={f.icon} size={18} /> {f.title}
                </h3>
                <p>{f.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FeatureRing />

      <StackShowcase />

      <DayOnCampus />

      {/* ---- How it works ------------------------------------------------------------------------- */}
      <section id="how" className="lp-section">
        <div className="lp-head lp-reveal">
          <span className="lp-kicker">How it works</span>
          <h2>Up and running in minutes.</h2>
        </div>
        <ol className="lp-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="lp-reveal" style={{ '--delay': `${i * 0.12}s` }}>
              <span className="lp-step-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="lp-step-icon">
                <Icon name={s.icon} size={22} />
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Comparison />

      {/* ---- Safety ------------------------------------------------------------------------------- */}
      <section id="safety" className="lp-section">
        <div className="lp-safety lp-reveal">
          <div className="lp-safety-visual" aria-hidden="true">
            <div className="lp-shield3d">
              <Icon name="shield" size={88} />
            </div>
          </div>
          <div>
            <span className="lp-kicker">Safety & privacy</span>
            <h2>Trust is the product.</h2>
            <ul className="lp-promises">
              {PROMISES.map(([t, d]) => (
                <li key={t}>
                  <span className="lp-check">
                    <Icon name="check" size={14} />
                  </span>
                  <div>
                    <strong>{t}</strong>
                    <span>{d}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <UnderTheHood />

      {/* ---- FAQ ---------------------------------------------------------------------------------- */}
      <section id="faq" className="lp-section lp-faq">
        <div className="lp-head lp-reveal">
          <span className="lp-kicker">FAQ</span>
          <h2>Questions, answered.</h2>
        </div>
        <div className="lp-faq-list lp-reveal">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---- Final call to action ----------------------------------------------------------------- */}
      <section className="lp-final lp-reveal">
        <img src={CAMPUSES.NUST.second} alt="" loading="lazy" data-parallax="-0.15" />
        <div>
          <h2>Ready to meet your people?</h2>
          <p>Verify your email, fill in your profile and see your first matches in a few minutes.</p>
          <SetupTimer />
          <div className="lp-cta center">
            <Link to="/register" className="button lp-btn-lg">
              Create free account <span aria-hidden="true">→</span>
            </Link>
            <Link to="/login" className="lp-btn-ghost light">
              I already have an account
            </Link>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-grid">
          <div>
            <div className="lp-brand static">
              <span className="brand-mark">
                <Icon name="shield" size={18} />
              </span>
              <span>Verified Student Platform</span>
            </div>
            <p>One trusted place for COMSATS, FAST and NUST students in Islamabad to connect and organise student life.</p>
          </div>
          <div>
            <h4>Product</h4>
            {NAV.slice(1).map((n) => (
              <button key={n.id} type="button" onClick={() => scrollToId(n.id)}>
                {n.label}
              </button>
            ))}
          </div>
          <div>
            <h4>Students</h4>
            <Link to="/register">Create account</Link>
            <Link to="/login">Sign in</Link>
          </div>
          <div>
            <h4>Project</h4>
            <span>SE-1001 Introduction to Software Engineering</span>
            <span>Islamabad · 2026</span>
          </div>
        </div>
        {/* CC BY-SA photos must be credited where they are shown: kept small and collapsed. */}
        <details className="lp-credits">
          <summary>Photo credits</summary>
          <p>
            {PHOTO_CREDITS.map(([what, who, licence, url], i) => (
              <span key={url}>
                {i > 0 && ' · '}
                <a href={url} target="_blank" rel="noreferrer">
                  {what}
                </a>{' '}
                — {who} ({licence})
              </span>
            ))}
          </p>
        </details>
      </footer>
      <FloatingCta />
    </div>
  );
}

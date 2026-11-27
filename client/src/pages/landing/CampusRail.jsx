import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { CAMPUSES, CAMPUS_ORDER } from '../../components/campuses.js';
import Icon from '../../components/Icon.jsx';

// Campus rail (S23 loop 8): the section slides up over the pinned hero, pins, and vertical scroll
// drives a horizontal track — intro → COMSATS → FAST → NUST → outro. Cards turn in 3D around the
// centre of the screen and their photos drift inside the frame; a ghost word moves slower behind.
// Plain sticky + one rAF scroll handler (no library). Reduced motion: a normal wrapped grid.
export default function CampusRail() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const stage = section.querySelector('.lp-rail-stage');
    const track = section.querySelector('.lp-rail-track');
    const cards = [...section.querySelectorAll('.lp-rail-card, .lp-rail-intro, .lp-rail-outro')];
    let distance = 0;
    let ticking = false;

    const measure = () => {
      distance = Math.max(0, track.scrollWidth - stage.clientWidth);
      section.style.height = `${stage.offsetHeight + distance}px`;
    };
    const compute = () => {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const pinTop = parseFloat(getComputedStyle(stage).top) || 0;
      const total = rect.height - stage.offsetHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, (pinTop - rect.top) / total)) : 0;
      section.style.setProperty('--rail', p.toFixed(4));
      track.style.transform = `translate3d(${(-p * distance).toFixed(1)}px, 0, 0)`;
      const mid = stage.clientWidth / 2;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const rel = (r.left + r.width / 2 - mid) / stage.clientWidth;
        card.style.setProperty('--rel', rel.toFixed(3));
        card.style.setProperty('--arel', Math.min(1, Math.abs(rel)).toFixed(3));
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(compute);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    // Photos change the track width when they load.
    section.querySelectorAll('img').forEach((img) => img.addEventListener('load', onResize, { once: true }));
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      section.style.height = '';
    };
  }, []);

  return (
    <section id="campuses" ref={sectionRef} className="lp-rail">
      <div className="lp-rail-stage">
        <div className="lp-rail-ghost" aria-hidden="true">
          COMSATS · FAST · NUST · COMSATS · FAST · NUST
        </div>
        <div className="lp-rail-track">
          <div className="lp-rail-intro">
            <span className="lp-kicker">Three campuses, one network</span>
            <h2>Made for students of COMSATS, FAST and NUST in Islamabad.</h2>
            <p className="lp-lead">Sign up with your official university email — every member is a verified student from one of these campuses.</p>
            <span className="lp-rail-hint" aria-hidden="true">
              Keep scrolling <span>→</span>
            </span>
          </div>
          {CAMPUS_ORDER.map((key, i) => {
            const c = CAMPUSES[key];
            return (
              <article key={key} className="lp-rail-card">
                <div className="lp-rail-media">
                  <img src={c.image} alt={c.alt} loading="lazy" />
                </div>
                <span className="lp-rail-num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="lp-rail-text">
                  <span className="lp-campus-tag">
                    <Icon name="cap" size={14} /> {c.place}
                  </span>
                  <h3>{c.name}</h3>
                  <p>{c.full}</p>
                </div>
              </article>
            );
          })}
          <div className="lp-rail-outro">
            <h3>
              Your campus is in.
              <br />
              <span className="lp-gradient-text">So are your people.</span>
            </h3>
            <p>One verified network across all three universities.</p>
            <Link to="/register" className="button lp-btn-lg">
              Join with your university email <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className="lp-rail-bar" aria-hidden="true">
          <i />
        </div>
      </div>
    </section>
  );
}

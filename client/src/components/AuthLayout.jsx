import { CAMPUSES, CAMPUS_ORDER } from './campuses.js';
import Icon from './Icon.jsx';

// Shared layout for register / verify / sign-in: dark hero panel + form card.

const FEATURES = [
  { icon: 'shield', title: 'Verified students only', text: 'COMSATS, FAST and NUST university emails' },
  { icon: 'users', title: 'Matched by compatibility', text: 'Friends, study partners and roommates' },
  { icon: 'car', title: 'Rides, rooms and shared bills', text: 'Organised with people you can trust' },
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-layout">
      <section className="auth-hero">
        {/* Real campus photos, slowly cross-fading behind the text (CSS only). */}
        <div className="auth-photos" aria-hidden="true">
          {CAMPUS_ORDER.map((key, i) => (
            <img key={key} src={CAMPUSES[key].image} alt="" style={{ '--i': i }} />
          ))}
        </div>
        <span className="pill">
          <Icon name="shield" size={14} /> Trusted student network · Islamabad
        </span>
        <h1>
          Find your people <span className="accent">on campus.</span>
        </h1>
        <p>One safe place to meet compatible students and sort out rooms, rides and bills together.</p>
        <ul className="feature-list">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <span className="feature-icon">
                <Icon name={feature.icon} />
              </span>
              <div>
                <strong>{feature.title}</strong>
                <span>{feature.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="auth-panel">
        <div className="card auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}

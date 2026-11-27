// Read-only view of the student's own profile, as section cards.
import Icon from '../../components/Icon.jsx';
import { whatsappIntroLink } from '../../utils/whatsapp.js';

function Row({ label, children }) {
  return (
    <div className="row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const Empty = () => <span className="empty">Not added yet</span>;

function Tags({ items }) {
  if (!items.length) return <Empty />;
  return (
    <span className="tag-list">
      {items.map((item) => (
        <span key={item} className="tag">
          {item}
        </span>
      ))}
    </span>
  );
}

const valueOr = (value, render = (v) => v) => (value === null || value === undefined || value === '' ? <Empty /> : render(value));

// showWhatsApp: true when viewing another (connected) student, never on your own profile.
export default function ProfileView({ profile, options, showWhatsApp = false }) {
  const { roommate } = profile;
  const slotLabel = (slot) => {
    const [day, code] = slot.split('-');
    const part = options.dayParts.find((p) => p.code === code);
    return `${day} ${part ? part.label.toLowerCase() : code}`;
  };

  return (
    <>
      <section className="card section-card">
        <div className="section-head">
          <span className="section-icon">
            <Icon name="phone" />
          </span>
          <h2>Contact</h2>
        </div>
        {profile.contactNumber ? (
          <>
            <dl className="detail-list">
              <Row label="Phone / WhatsApp">{profile.contactNumber}</Row>
            </dl>
            {showWhatsApp && (
              <a className="button" href={whatsappIntroLink(profile.contactNumber, profile.name)} target="_blank" rel="noreferrer">
                Message on WhatsApp
              </a>
            )}
            <p className="hint">
              <Icon name="lock" size={13} /> Only shared after you and another student both accept a request.
            </p>
          </>
        ) : (
          <p className="hint">
            <Icon name="lock" size={13} /> Contact details are shared only after you both accept a connection request.
          </p>
        )}
      </section>

      <section className="card section-card">
        <div className="section-head">
          <span className="section-icon">
            <Icon name="users" />
          </span>
          <h2>Friends &amp; study partners</h2>
        </div>
        <dl className="detail-list">
          <Row label="Interests">
            <Tags items={profile.interests} />
          </Row>
          <Row label="Study habit">{valueOr(profile.studyHabit)}</Row>
          <Row label="Free time">
            <Tags items={profile.availability.map(slotLabel)} />
          </Row>
        </dl>
      </section>

      <section className="card section-card">
        <div className="section-head">
          <span className="section-icon">
            <Icon name="home" />
          </span>
          <h2>Roommate preferences</h2>
        </div>
        <dl className="detail-list">
          <Row label="Budget">{valueOr(roommate.budget, (b) => `PKR ${b.toLocaleString()} / month`)}</Row>
          <Row label="Area">{valueOr(roommate.preferredLocation)}</Row>
          <Row label="Cleanliness">{valueOr(roommate.cleanliness, (c) => `${c} / 5`)}</Row>
          <Row label="Sleep">{valueOr(roommate.sleepHabit)}</Row>
          <Row label="Smoking">{valueOr(roommate.smoking, (s) => (s ? 'Yes' : 'No'))}</Row>
        </dl>
      </section>
    </>
  );
}

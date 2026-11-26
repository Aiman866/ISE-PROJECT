import { CAMPUSES } from './campuses.js';
import Icon from './Icon.jsx';
import { initialsOf } from './TopBar.jsx';

// Header card shared by "My profile" and another student's profile.
// `avatar` lets My profile pass the photo-upload control; otherwise a plain avatar is shown.
export default function ProfileHeader({ name, university, degree, semester, photoUrl, avatar, action }) {
  return (
    <section className="profile-hero">
      {/* Banner: a real photo of the student's own campus (university comes from the server). */}
      <div className="banner" style={CAMPUSES[university] ? { '--campus': `url(${CAMPUSES[university].image})` } : undefined}>
        {CAMPUSES[university] && <span className="banner-place">{CAMPUSES[university].place}</span>}
      </div>
      <div className="body">
        {avatar ?? (
          <span className="avatar large">
            {photoUrl ? <img src={photoUrl} alt={`${name}'s profile photo`} /> : initialsOf(name)}
          </span>
        )}
        <div className="identity">
          <h1>{name}</h1>
          <div className="badges">
            <span className="badge success">
              <Icon name="shield" size={14} /> Verified student
            </span>
            <span className="badge neutral">
              <Icon name="cap" size={14} /> {university}
            </span>
            {degree && (
              <span className="badge neutral">
                {degree} · Semester {semester}
              </span>
            )}
          </div>
        </div>
        {action}
      </div>
    </section>
  );
}

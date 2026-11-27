import { useEffect, useState } from 'react';

import { profileApi } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';
import ProfileHeader from '../../components/ProfileHeader.jsx';
import ProfileStrength from '../../components/ProfileStrength.jsx';
import TrustBadges from '../../components/TrustBadges.jsx';
import DeleteAccountCard from './DeleteAccountCard.jsx';
import ProfileForm from './ProfileForm.jsx';
import ProfilePhoto from './ProfilePhoto.jsx';
import ProfileView from './ProfileView.jsx';
import Loading from '../../components/Loading.jsx';

const CATEGORIES = [
  { key: 'friend', icon: 'users', label: 'Friends' },
  { key: 'studyPartner', icon: 'book', label: 'Study partners' },
  { key: 'roommate', icon: 'home', label: 'Roommates' },
];

// Which match categories the profile is complete for. Computed by the server (BR-21).
function Readiness({ readiness }) {
  return (
    <div className="readiness">
      {CATEGORIES.map(({ key, icon, label }) => (
        <div key={key} className={readiness[key] ? 'card ready-card on' : 'card ready-card off'}>
          <span className="icon-circle">
            <Icon name={readiness[key] ? 'check' : icon} size={18} />
          </span>
          <div>
            {label}
            <small>{readiness[key] ? 'Visible in matches' : 'Add details to appear'}</small>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProfileHero({ profile, account, onEdit, onProfileChange }) {
  const name = profile?.name || account.email.split('@')[0];
  return (
    <ProfileHeader
      name={profile ? profile.name : 'Create your profile'}
      university={account.university}
      degree={profile?.degree}
      semester={profile?.semester}
      avatar={<ProfilePhoto profile={profile} name={name} onChange={onProfileChange} />}
      action={
        onEdit && (
          <button type="button" className="secondary" onClick={onEdit}>
            <Icon name="edit" size={16} /> Edit profile
          </button>
        )
      }
    />
  );
}

// /profile — create mode when the student has no profile yet, otherwise view with Edit.
export default function ProfilePage() {
  const { user } = useAuth();
  const [options, setOptions] = useState(null);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([
      profileApi.options(),
      profileApi.getMine().catch((err) => {
        if (err.status === 404) return { profile: null };
        throw err;
      }),
    ])
      .then(([optionData, profileData]) => {
        setOptions(optionData);
        setProfile(profileData.profile);
        setEditing(!profileData.profile);
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  async function handleSave(values) {
    const data = await profileApi.saveMine(values);
    setProfile(data.profile);
    setEditing(false);
    setSaved(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (loadError) {
    return (
      <main className="page">
        <p className="error">{loadError}</p>
      </main>
    );
  }
  if (!options) return <Loading />;

  return (
    <main className="page">
      <ProfileHero
        profile={profile}
        account={user}
        onProfileChange={setProfile}
        onEdit={!editing ? () => { setEditing(true); setSaved(false); } : null}
      />

      {!editing && (
        <Notice style={{ marginBottom: '1rem' }} onClose={() => setSaved(false)}>
          {saved ? 'Profile saved.' : null}
        </Notice>
      )}
      {!profile && (
        <p className="muted" style={{ margin: '0 0 1rem' }}>
          Takes about 2 minutes. Optional sections can be filled in later. You can add a photo after saving.
        </p>
      )}
      {profile && !editing && (
        <TrustBadges userId={profile.userId} university={profile.university} memberSince={profile.memberSince} />
      )}
      {profile && !editing && (
        <ProfileStrength strength={profile.strength} onImprove={() => { setEditing(true); setSaved(false); }} />
      )}
      {profile && !editing && <Readiness readiness={profile.matchReadiness} />}

      {editing ? (
        <ProfileForm
          options={options}
          initial={profile}
          account={user}
          onSave={handleSave}
          onCancel={profile ? () => setEditing(false) : null}
        />
      ) : (
        <>
          <ProfileView profile={profile} options={options} />
          <DeleteAccountCard />
        </>
      )}
    </main>
  );
}

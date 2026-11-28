import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { profileApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import ProfileHeader from '../../components/ProfileHeader.jsx';
import TrustBadges from '../../components/TrustBadges.jsx';
import ProfileView from '../profile/ProfileView.jsx';
import ConnectPanel from './ConnectPanel.jsx';
import SafetyCard from './SafetyCard.jsx';
import Loading from '../../components/Loading.jsx';

// /students/:userId — another student's profile (FR-03 step 6) with the Connect panel (FR-04).
// The server decides what is visible: the contact number appears only after a Connection (NFR-03).
export default function StudentProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, profile: null, options: null, error: '' });

  const load = useCallback(
    () =>
      Promise.all([profileApi.getStudent(userId), profileApi.options()])
        .then(([{ profile }, options]) => setState({ loading: false, profile, options, error: '' }))
        .catch((err) => setState({ loading: false, profile: null, options: null, error: err.message })),
    [userId],
  );

  useEffect(() => {
    setState({ loading: true, profile: null, options: null, error: '' });
    load();
  }, [load]);

  const back = (
    <button type="button" className="ghost back-link" onClick={() => navigate(-1)}>
      ← Back
    </button>
  );

  if (state.loading) return <Loading />;

  if (state.error) {
    return (
      <main className="page">
        {back}
        <section className="card empty-state">
          <span className="section-icon">
            <Icon name="user" />
          </span>
          <h2>{state.error}</h2>
          <p className="muted">The student may have left the platform.</p>
          <Link to="/matches" className="button secondary">
            Back to matches
          </Link>
        </section>
      </main>
    );
  }

  const { profile, options } = state;
  return (
    <main className="page">
      {back}
      <ProfileHeader
        name={profile.name}
        university={profile.university}
        degree={profile.degree}
        semester={profile.semester}
        photoUrl={profile.photoUrl}
      />
      <TrustBadges userId={userId} university={profile.university} memberSince={profile.memberSince} />
      <ConnectPanel userId={userId} onChange={load} />
      <ProfileView profile={profile} options={options} showWhatsApp />
      <SafetyCard userId={userId} name={profile.name} />
    </main>
  );
}

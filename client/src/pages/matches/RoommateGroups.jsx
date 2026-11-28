import { useState } from 'react';
import { Link } from 'react-router-dom';

import { matchApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import { initialsOf } from '../../components/TopBar.jsx';

// S35 (PRD D-36): suggested roommate groups of three (you + two students). The group score is
// the lowest of the three pair scores, all calculated by the server's Match Score engine.
export default function RoommateGroups({ sameGender }) {
  const [state, setState] = useState({ open: false, loading: false, groups: null, error: '' });

  async function show() {
    setState({ open: true, loading: true, groups: null, error: '' });
    try {
      const data = await matchApi.groups({ sameGender });
      setState({ open: true, loading: false, groups: data.groups, error: '' });
    } catch (err) {
      setState({ open: true, loading: false, groups: null, error: err.message });
    }
  }

  if (!state.open) {
    return (
      <section className="card groups-teaser">
        <div>
          <h2>
            <Icon name="users" size={18} /> Looking for a flat for three?
          </h2>
          <p className="muted">See pairs of students who match you — and each other.</p>
        </div>
        <button type="button" className="secondary" onClick={show}>
          Show suggested groups
        </button>
      </section>
    );
  }

  const nameOf = (group, id) => (id === 'you' ? 'You' : group.members.find((m) => m.userId === id)?.name.split(' ')[0]);

  return (
    <section className="card groups-panel">
      <h2>
        <Icon name="users" size={18} /> Suggested groups of three
      </h2>
      <p className="muted">A group is only as strong as its weakest pair, so the group score is the lowest of the three pair scores.</p>
      {state.loading && <p className="muted">Finding groups…</p>}
      {state.error && <p className="error">{state.error}</p>}
      {state.groups?.length === 0 && <p className="muted">Not enough compatible students for a group yet.</p>}
      <ol className="group-list">
        {state.groups?.map((g) => (
          <li key={g.members.map((m) => m.userId).join('-')} className="group-card">
            <div className="group-people">
              <span className="avatar">You</span>
              {g.members.map((m) => (
                <Link key={m.userId} to={`/students/${m.userId}`} className="group-person">
                  <span className="avatar">{m.photoUrl ? <img src={m.photoUrl} alt="" /> : initialsOf(m.name)}</span>
                  <span>
                    <strong>{m.name}</strong>
                    <small>
                      {m.university} · Semester {m.semester}
                    </small>
                  </span>
                </Link>
              ))}
              <span className="group-score" aria-label={`Group score ${g.score}%`}>
                {g.score}%
              </span>
            </div>
            <p className="group-pairs">
              {g.pairs.map((p) => (
                <span key={p.between.join('-')} className={p.score === g.score ? 'weakest' : ''}>
                  {nameOf(g, p.between[0])} + {nameOf(g, p.between[1])}: {p.score}%
                </span>
              ))}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

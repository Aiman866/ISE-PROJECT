import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { matchApi, profileApi } from '../../api/client.js';
import { SelectField } from '../../components/ChoiceInputs.jsx';
import Icon from '../../components/Icon.jsx';
import Notice from '../../components/Notice.jsx';
import Pagination from '../../components/Pagination.jsx';
import MatchCard from './MatchCard.jsx';
import RoommateGroups from './RoommateGroups.jsx';

const CATEGORIES = [
  { value: 'friend', label: 'Friends', icon: 'users' },
  { value: 'studyPartner', label: 'Study partners', icon: 'book' },
  { value: 'roommate', label: 'Roommates', icon: 'home', sameGender: true },
];

const range = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => String(min + i));

function EmptyState({ icon, title, children }) {
  return (
    <section className="card empty-state">
      <span className="section-icon">
        <Icon name={icon} />
      </span>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

// /matches — ranked students for a category (FR-03). Scores, order and filtering all come
// from the server; this page only displays them.
export default function MatchesPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const notice = location.state?.notice;
  const q = params.get('q') ?? '';
  const [searchText, setSearchText] = useState(q);
  const category = CATEGORIES.some((c) => c.value === params.get('category'))
    ? params.get('category')
    : 'friend';
  const degree = params.get('degree') ?? '';
  const semester = params.get('semester') ?? '';
  const allowsSameGender = CATEGORIES.find((c) => c.value === category).sameGender === true;
  const sameGender = allowsSameGender && params.get('sameGender') === 'true';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const [options, setOptions] = useState(null);
  const [state, setState] = useState({ loading: true, results: [], page: null, missingFields: null, error: '' });

  useEffect(() => {
    profileApi.options().then(setOptions).catch(() => setOptions(null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '', missingFields: null }));
    matchApi
      .find({ category, degree, semester, sameGender, q, page })
      .then((data) => !cancelled && setState({ loading: false, results: data.results, page: data.page, missingFields: null, error: '' }))
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 409) {
          setState({ loading: false, results: [], missingFields: err.data.missingFields ?? [], error: err.message });
        } else {
          setState({ loading: false, results: [], missingFields: null, error: err.message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [category, degree, semester, sameGender, q, page]);

  function update(next) {
    // Any filter change starts again from page 1; only the pager sets a page.
    const merged = { category, degree, semester, sameGender: sameGender ? 'true' : '', q, page: '', ...next };
    // The same-gender limit belongs to the roommate category only (BR-14).
    if (!CATEGORIES.find((c) => c.value === merged.category).sameGender) merged.sameGender = '';
    setParams(Object.fromEntries(Object.entries(merged).filter(([, v]) => v)), { replace: true });
  }

  // Search as you type, but only ask the server once typing pauses (300 ms).
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === q) return undefined;
    const timer = setTimeout(() => update({ q: trimmed }), 300);
    return () => clearTimeout(timer);
  }, [searchText]); // only the typed text should trigger this

  const currentLabel = CATEGORIES.find((c) => c.value === category).label.toLowerCase();

  return (
    <main className="page">
      <div className="page-title">
        <h1>Find your match</h1>
        <p className="muted">Verified students ranked by how well you match. Contact details are shared only after you both accept.</p>
      </div>

      <Notice
        style={{ marginBottom: '1rem' }}
        onClose={() => navigate(`${location.pathname}${location.search}`, { replace: true, state: null })}
      >
        {notice}
      </Notice>

      <label className="search-bar" htmlFor="match-search">
        <Icon name="search" size={18} />
        <input
          id="match-search"
          type="search"
          placeholder="Search by name…"
          maxLength={60}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        {searchText && (
          <button type="button" className="ghost" aria-label="Clear search" onClick={() => setSearchText('')}>
            <Icon name="close" size={16} />
          </button>
        )}
      </label>

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Match category">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="tab"
              aria-selected={c.value === category}
              className={`segment ${c.value === category ? 'segment-on' : ''}`}
              onClick={() => update({ category: c.value })}
            >
              <Icon name={c.icon} size={16} /> {c.label}
            </button>
          ))}
        </div>

        {options && (
          <div className="filters">
            {allowsSameGender && (
              <label className="toggle" htmlFor="sameGender">
                <input
                  id="sameGender"
                  type="checkbox"
                  checked={sameGender}
                  onChange={(event) => update({ sameGender: event.target.checked ? 'true' : '' })}
                />
                <span className="toggle-track" aria-hidden="true" />
                Same gender only
              </label>
            )}
            <SelectField
              id="degree"
              label="Degree"
              value={degree || null}
              options={options.degrees}
              placeholder="Any degree"
              onChange={(value) => update({ degree: value ?? '' })}
            />
            <SelectField
              id="semester"
              label="Semester"
              value={semester || null}
              options={range(options.semesters.min, options.semesters.max)}
              placeholder="Any"
              onChange={(value) => update({ semester: value ?? '' })}
            />
          </div>
        )}
      </div>

      {state.loading && <p className="muted">Finding matches…</p>}

      {!state.loading && state.missingFields && (
        <EmptyState icon="user" title={state.error}>
          <p className="muted">
            Missing: <strong>{state.missingFields.join(', ')}</strong>
          </p>
          <Link to="/profile" className="button">
            Complete my profile
          </Link>
        </EmptyState>
      )}

      {!state.loading && state.error && !state.missingFields && <p className="error">{state.error}</p>}

      {!state.loading && !state.error && state.results.length === 0 && (
        <EmptyState icon="users" title={q ? `No one named “${q}” in your ${currentLabel} matches` : `No ${currentLabel} matches yet`}>
          <p className="muted">
            {q || degree || semester ? 'Try another name or remove a filter.' : 'Check back as more students join.'}
          </p>
        </EmptyState>
      )}

      {category === 'roommate' && !state.loading && state.results.length > 1 && <RoommateGroups key={String(sameGender)} sameGender={sameGender} />}

      {!state.loading && state.results.length > 0 && (
        <>
          <p className="muted result-count">
            {state.page.total} {state.page.total === 1 ? 'student' : 'students'} · best matches first
            {state.page.totalPages > 1 && ` · page ${state.page.number} of ${state.page.totalPages}`}
          </p>
          <div className="match-list">
            {state.results.map((match, i) => (
              <MatchCard
                key={match.userId}
                match={match}
                dayParts={options?.dayParts ?? []}
                serial={(state.page.number - 1) * state.page.size + i + 1}
              />
            ))}
          </div>
          <Pagination
            page={state.page.number}
            totalPages={state.page.totalPages}
            total={state.page.total}
            size={state.page.size}
            label="students"
            onChange={(p) => update({ page: p > 1 ? String(p) : '' })}
          />
        </>
      )}
    </main>
  );
}

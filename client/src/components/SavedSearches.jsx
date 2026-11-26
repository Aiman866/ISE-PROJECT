import { useCallback, useEffect, useState } from 'react';

import Icon from './Icon.jsx';

// S32 (PRD D-33): "Save this search" + the student's saved searches as chips. When a new room or
// ride matches a saved search, the server writes an in-app notification (pull model).
// `api` = { list, save, remove }; `describe(search)` = chip text; `current` = filters to save.
export default function SavedSearches({ api, current, describe }) {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => api.list().then((d) => setItems(d.searches)).catch(() => setItems([])), [api]);
  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    setError('');
    setMessage('');
    try {
      await api.save(current);
      setMessage('Search saved — we will notify you when something new matches.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError('');
    try {
      await api.remove(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="saved-searches">
      <div className="saved-row">
        <button type="button" className="secondary small" onClick={save}>
          <Icon name="bell" size={14} /> Save this search
        </button>
        {items.map((s) => (
          <span key={s.id} className="saved-chip">
            {describe(s)}
            <button type="button" className="notice-close" aria-label="Delete saved search" title="Delete" onClick={() => remove(s.id)}>
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
      </div>
      {message && <p className="hint">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

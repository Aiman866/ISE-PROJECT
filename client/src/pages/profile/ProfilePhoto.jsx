import { useRef, useState } from 'react';

import { profileApi } from '../../api/client.js';
import Icon from '../../components/Icon.jsx';
import { initialsOf } from '../../components/TopBar.jsx';
import { toSquareJpegDataUrl } from '../../utils/image.js';

// Avatar with photo upload (HD-28). The camera button adds or replaces the photo;
// initials are shown when there is no photo.
export default function ProfilePhoto({ profile, name, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const dataUrl = await toSquareJpegDataUrl(file);
      const { profile: updated } = await profileApi.setPhoto(dataUrl);
      onChange(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const label = profile?.photoUrl ? 'Change photo' : 'Add photo';

  return (
    <div className="avatar-wrap">
      <span className="avatar large">
        {profile?.photoUrl ? <img src={profile.photoUrl} alt={`${name}'s profile photo`} /> : initialsOf(name)}
      </span>
      {profile && (
        <>
          <button
            type="button"
            className="photo-button"
            title={label}
            aria-label={label}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Icon name="camera" size={15} />
          </button>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFile} />
        </>
      )}
      {error && <p className="error photo-error">{error}</p>}
    </div>
  );
}

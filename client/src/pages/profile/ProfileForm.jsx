import { useState } from 'react';

import { AvailabilityGrid, ChipSelect, SegmentedControl, SelectField } from '../../components/ChoiceInputs.jsx';
import { ErrorMessage, FormField } from '../../components/FormField.jsx';
import Icon from '../../components/Icon.jsx';

const EMPTY_PROFILE = {
  name: '',
  gender: null,
  degree: null,
  semester: null,
  contactNumber: '',
  interests: [],
  availability: [],
  studyHabit: null,
  roommate: { budget: null, preferredLocation: null, cleanliness: null, sleepHabit: null, smoking: null },
};

const range = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

// Only the fields a student may edit are sent. University, email and server-computed
// fields are never part of the request (fix for the S02 review bug).
function toEditableFields(form) {
  return {
    name: form.name,
    gender: form.gender,
    degree: form.degree,
    semester: form.semester === null || form.semester === '' ? null : Number(form.semester),
    contactNumber: form.contactNumber,
    interests: form.interests,
    availability: form.availability,
    studyHabit: form.studyHabit,
    roommate: { ...form.roommate },
  };
}

function SectionHead({ icon, title, hint }) {
  return (
    <div className="section-head">
      <span className="section-icon">
        <Icon name={icon} />
      </span>
      <div>
        <h2>{title}</h2>
        {hint && <p className="hint">{hint}</p>}
      </div>
    </div>
  );
}

// Create/edit form. Every rule is checked by the server; the form collects input and
// shows the server's message.
export default function ProfileForm({ options, initial, account, onSave, onCancel }) {
  const [form, setForm] = useState(() => (initial ? toEditableFields(initial) : EMPTY_PROFILE));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));
  const setRoommate = (field) => (value) =>
    setForm((current) => ({ ...current, roommate: { ...current.roommate, [field]: value } }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(toEditableFields(form));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const { limits } = options;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <section className="card section-card">
        <SectionHead icon="user" title="About you" hint="Required — this is what other students see first." />
        <div className="locked-row">
          <span className="locked">
            <Icon name="cap" size={16} /> <strong>{account.university}</strong> <Icon name="lock" size={14} />
          </span>
          <span className="locked">
            <Icon name="mail" size={16} /> <strong>{account.email}</strong> <Icon name="lock" size={14} />
          </span>
        </div>
        <FormField
          id="name"
          label="Full name"
          placeholder="e.g. Ayesha Khan"
          value={form.name}
          onChange={(e) => set('name')(e.target.value)}
        />
        <SegmentedControl
          label="Gender"
          value={form.gender}
          options={options.genders.map((g) => ({ value: g, label: g }))}
          onChange={set('gender')}
        />
        <div className="two-columns">
          <SelectField id="degree" label="Degree" value={form.degree} options={options.degrees} onChange={set('degree')} />
          <SelectField
            id="semester"
            label="Semester"
            value={form.semester === null ? '' : String(form.semester)}
            options={range(options.semesters.min, options.semesters.max).map(String)}
            onChange={set('semester')}
          />
        </div>
      </section>

      <section className="card section-card">
        <SectionHead icon="phone" title="Contact" hint="Only shared after you and another student both accept a request." />
        <FormField
          id="contactNumber"
          label="Phone / WhatsApp number"
          inputMode="tel"
          placeholder="03xxxxxxxxx"
          value={form.contactNumber}
          onChange={(e) => set('contactNumber')(e.target.value)}
        />
      </section>

      <section className="card section-card">
        <SectionHead icon="users" title="Friends & study partners" hint="Optional — fill these to appear in friend and study-partner matches." />
        <ChipSelect label="Your interests" options={options.interests} selected={form.interests} onChange={set('interests')} />
        <SegmentedControl
          label="How do you like to study?"
          value={form.studyHabit}
          options={options.studyHabits.map((s) => ({ value: s, label: s }))}
          onChange={set('studyHabit')}
        />
        <AvailabilityGrid
          days={options.days}
          dayParts={options.dayParts}
          selected={form.availability}
          onChange={set('availability')}
        />
      </section>

      <section className="card section-card">
        <SectionHead icon="home" title="Roommate preferences" hint="Optional — fill all five to appear in roommate matches." />
        <div className="two-columns">
          <FormField
            id="budget"
            label={`Monthly budget (PKR ${limits.budgetMin.toLocaleString()}–${limits.budgetMax.toLocaleString()})`}
            type="number"
            inputMode="numeric"
            placeholder="e.g. 15000"
            value={form.roommate.budget ?? ''}
            onChange={(e) => setRoommate('budget')(e.target.value === '' ? null : Number(e.target.value))}
          />
          <SelectField
            id="preferredLocation"
            label="Preferred area"
            value={form.roommate.preferredLocation}
            options={options.areas}
            onChange={setRoommate('preferredLocation')}
          />
        </div>
        <SegmentedControl
          label={`Cleanliness (${limits.cleanlinessMin} relaxed → ${limits.cleanlinessMax} very tidy)`}
          value={form.roommate.cleanliness}
          options={range(limits.cleanlinessMin, limits.cleanlinessMax).map((n) => ({ value: n, label: String(n) }))}
          onChange={setRoommate('cleanliness')}
        />
        <div className="two-columns">
          <SegmentedControl
            label="Sleep schedule"
            value={form.roommate.sleepHabit}
            options={options.sleepHabits.map((s) => ({ value: s, label: s }))}
            onChange={setRoommate('sleepHabit')}
          />
          <SegmentedControl
            label="Do you smoke?"
            value={form.roommate.smoking}
            options={[
              { value: false, label: 'No' },
              { value: true, label: 'Yes' },
            ]}
            onChange={setRoommate('smoking')}
          />
        </div>
      </section>

      <div className="save-bar">
        <ErrorMessage>{error}</ErrorMessage>
        <div className="actions">
          {onCancel && (
            <button type="button" className="secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </div>
    </form>
  );
}

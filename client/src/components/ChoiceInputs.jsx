// Reusable inputs for fixed option lists. Options always come from the API.

export function SelectField({ id, label, value, options, onChange, placeholder = 'Choose…' }) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

// Single choice shown as a segmented control. options: [{ value, label }].
export function SegmentedControl({ label, value, options, onChange }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="segmented" role="radiogroup">
        {options.map((option) => {
          const on = value === option.value;
          return (
            <button
              key={String(option.value)}
              type="button"
              role="radio"
              aria-checked={on}
              className={on ? 'segment segment-on' : 'segment'}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ChipSelect({ label, options, selected, onChange }) {
  const toggle = (option) =>
    onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);

  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="chips">
        {options.map((option) => {
          const on = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              className={on ? 'chip chip-on' : 'chip'}
              aria-pressed={on}
              onClick={() => toggle(option)}
            >
              {on ? `✓ ${option}` : option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

// Weekly availability: days down, parts of the day across. Slot values look like "Mon-E".
export function AvailabilityGrid({ days, dayParts, selected, onChange }) {
  const toggle = (slot) =>
    onChange(selected.includes(slot) ? selected.filter((item) => item !== slot) : [...selected, slot]);

  return (
    <fieldset className="field">
      <legend>When are you usually free?</legend>
      <div className="availability">
        <span aria-hidden="true" />
        {dayParts.map((part) => (
          <span key={part.code} className="head">
            {part.label}
          </span>
        ))}
        {days.map((day) => (
          <div key={day} style={{ display: 'contents' }}>
            <span className="day">{day}</span>
            {dayParts.map((part) => {
              const slot = `${day}-${part.code}`;
              const on = selected.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  className={on ? 'slot slot-on' : 'slot'}
                  aria-pressed={on}
                  aria-label={`${day} ${part.label}`}
                  onClick={() => toggle(slot)}
                >
                  {on ? '✓' : part.code}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

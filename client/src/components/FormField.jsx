import { Children } from 'react';

export function FormField({ label, id, ...inputProps }) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} {...inputProps} />
    </label>
  );
}

// Renders nothing unless there is real content. Children.toArray drops null/undefined/false
// (empty strings are filtered explicitly),
// so `{error?.message}{error?.data?.flag && <Link/>}` with no error shows no empty red box.
export function ErrorMessage({ children }) {
  if (Children.toArray(children).filter((child) => child !== '').length === 0) return null;
  return (
    <p className="error" role="alert">
      {children}
    </p>
  );
}

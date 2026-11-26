import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import Icon from './Icon.jsx';

// Success message the student can close with ✕ (HD-36). S29: shown as a toast at the bottom of
// the screen that also closes itself after a few seconds; errors stay inline next to the form.
// A new message shows again even if an earlier one was closed. Renders nothing without content.
const AUTO_CLOSE_MS = 6000;

export default function Notice({ children, onClose }) {
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    setClosed(false);
    if (!children) return undefined;
    const timer = setTimeout(() => {
      setClosed(true);
      onClose?.();
    }, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the message changes
  }, [children]);

  if (!children || closed) return null;

  function close() {
    setClosed(true);
    onClose?.();
  }

  return createPortal(
    <div className="toast" role="status" aria-live="polite">
      <span className="toast-icon">
        <Icon name="check" size={16} />
      </span>
      <span>{children}</span>
      <button type="button" className="notice-close" aria-label="Close message" title="Close" onClick={close}>
        <Icon name="close" size={16} />
      </button>
    </div>,
    document.body,
  );
}

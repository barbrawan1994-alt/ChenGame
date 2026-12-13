import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function FieldDialog({ name, label, onClose, children }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog className={`field-dialog ${name}`} ref={dialog} aria-label={label}
      onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="field-sheet">
        {children}
        <button type="button" className="field-close" onClick={onClose} title="关闭" aria-label="关闭"><X size={21}/></button>
      </div>
    </dialog>, document.body
  );
}

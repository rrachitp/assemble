// toast("Saved") shows a snackbar; await confirm({ title, body }) replaces window.confirm()
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const FeedbackContext = createContext();
export const useToast = () => useContext(FeedbackContext).toast;
export const useConfirm = () => useContext(FeedbackContext).confirm;

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const ref = useRef();

  const dismiss = (id) => setToasts((list) => list.filter((t) => t.id !== id));

  const toast = useCallback((text, kind = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((list) => [...list.slice(-2), { id, text, kind }]);
    setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3500);
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);

  useEffect(() => { if (dialog) ref.current?.showModal(); }, [dialog]);

  const close = (answer) => {
    ref.current?.close();
    dialog?.resolve(answer);
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={"toast" + (t.kind === "error" ? " error" : "")}>
            <span className="grow">{t.text}</span>
            <button onClick={() => dismiss(t.id)}>Dismiss</button>
          </div>
        ))}
      </div>

      {dialog && (
        <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); close(false); }}>
          <h2>{dialog.title}</h2>
          {dialog.body && <p className="dialog-body">{dialog.body}</p>}
          <div className="form-actions">
            <button className="btn text" onClick={() => close(false)}>Cancel</button>
            <button className={"btn" + (dialog.danger ? " danger" : "")} onClick={() => close(true)} autoFocus>
              {dialog.confirmText || "Confirm"}
            </button>
          </div>
        </dialog>
      )}
    </FeedbackContext.Provider>
  );
}

export function Modal({ open, onClose, title, wide, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={"dialog" + (wide ? " wide" : "")} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => {
        // close only when the dark backdrop (outside the box) is clicked
        if (e.target !== ref.current) return;
        const r = ref.current.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose();
      }}>
      {open && (<><h2>{title}</h2>{children}</>)}
    </dialog>
  );
}

/**
 * Site-styled replacements for the browser's alert() and confirm().
 *
 *   toast("Product added")                      small message, bottom right, closes by itself
 *   toast("Could not save", { type: "error" })  stays longer, with a close button
 *   if (await confirmDialog("Delete this?", { danger: true })) { ... }
 *
 * Brings its own styles, so it works on any page (admin or public).
 */

const STYLE_ID = "notify-styles";

const CSS = `
.notify-root {
  position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 5002;
  display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;
  pointer-events: none; max-width: calc(100vw - 2.5rem);
}
.notify-toast {
  pointer-events: auto; display: flex; align-items: flex-start; gap: 0.75rem;
  width: 320px; max-width: 100%; padding: 0.85rem 0.9rem 0.85rem 1rem;
  background: #1e1e1e; color: #ffffff; border-left: 3px solid #ffd500;
  font: 400 0.875rem/1.45 'Inter', 'Sarabun', system-ui, sans-serif;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
  animation: notify-in 0.22s cubic-bezier(0.2, 0.6, 0.2, 1);
}
.notify-toast.success { border-left-color: #4caf50; }
.notify-toast.error { border-left-color: #ef5350; }
.notify-toast.leaving { animation: notify-out 0.2s ease forwards; }
.notify-icon { flex-shrink: 0; width: 18px; height: 18px; margin-top: 1px; }
.notify-toast.success .notify-icon { color: #81c784; }
.notify-toast.error .notify-icon { color: #ef9a9a; }
.notify-toast.info .notify-icon { color: #ffd500; }
.notify-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.notify-close {
  flex-shrink: 0; width: 22px; height: 22px; margin: -2px -2px 0 0; padding: 0;
  background: none; border: 0; color: rgba(255, 255, 255, 0.6); cursor: pointer;
  font-size: 1.15rem; line-height: 1;
}
.notify-close:hover { color: #ffffff; }
@keyframes notify-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes notify-out { to { opacity: 0; transform: translateX(12px); } }

.notify-overlay {
  position: fixed; inset: 0; z-index: 5001; display: flex; align-items: center; justify-content: center;
  padding: 1rem; background: rgba(20, 20, 20, 0.6); animation: notify-fade 0.15s ease;
}
@keyframes notify-fade { from { opacity: 0; } }
.notify-dialog {
  width: 100%; max-width: 420px; padding: 1.75rem; background: #ffffff; color: #1e1e1e;
  font: 400 0.95rem/1.6 'Inter', 'Sarabun', system-ui, sans-serif;
  animation: notify-in 0.2s cubic-bezier(0.2, 0.6, 0.2, 1);
}
.notify-dialog h2 {
  margin: 0 0 0.6rem; font-size: 1.35rem; font-weight: 300; letter-spacing: -0.01em; color: #1e1e1e;
}
.notify-dialog p { margin: 0 0 1.75rem; color: #5c5c5c; overflow-wrap: anywhere; }
.notify-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.notify-btn {
  padding: 0.8rem 1.25rem; border: 1px solid #1e1e1e; background: transparent; color: #1e1e1e; cursor: pointer;
  font: 600 0.72rem/1.2 'Inter', 'Sarabun', system-ui, sans-serif; text-transform: uppercase; letter-spacing: 0.14em;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}
.notify-btn:hover { background: #f6f6f6; }
.notify-btn.primary { background: #1e1e1e; color: #ffffff; }
.notify-btn.primary:hover { background: #ffd500; border-color: #ffd500; color: #1e1e1e; }
.notify-btn.danger { background: #c62828; border-color: #c62828; color: #ffffff; }
.notify-btn.danger:hover { background: #a91f1f; border-color: #a91f1f; }
.notify-btn:focus-visible { outline: 2px solid #1e1e1e; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .notify-toast, .notify-toast.leaving, .notify-overlay, .notify-dialog { animation: none; }
}
`;

const ICONS = {
  success: '<path d="M20 6 9 17l-5-5"/>',
  error: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
};

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

function toastRoot() {
  let root = document.querySelector(".notify-root");
  if (!root) {
    root = document.createElement("div");
    root.className = "notify-root";
    document.body.appendChild(root);
  }
  return root;
}

/**
 * Shows a small message in the bottom-right corner.
 * type: "success" | "error" | "info". Errors stay up longer; duration 0 keeps it until closed.
 */
export function toast(message, { type = "success", duration } = {}) {
  ensureStyles();
  const el = document.createElement("div");
  el.className = `notify-toast ${type}`;
  // Errors interrupt screen readers; other messages wait their turn.
  el.setAttribute("role", type === "error" ? "alert" : "status");
  el.innerHTML = `<svg class="notify-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[type] || ICONS.info}</svg>
    <div class="notify-text"></div>
    <button type="button" class="notify-close" aria-label="Close">&times;</button>`;
  el.querySelector(".notify-text").textContent = message;

  let timer;
  const close = () => {
    clearTimeout(timer);
    if (el.classList.contains("leaving")) return;
    el.classList.add("leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400); // in case animations are off
  };
  const wait = duration ?? (type === "error" ? 7000 : 3500);
  const start = () => { if (wait > 0) timer = setTimeout(close, wait); };

  el.querySelector(".notify-close").addEventListener("click", close);
  // Hovering keeps the message open so it can be read.
  el.addEventListener("mouseenter", () => clearTimeout(timer));
  el.addEventListener("mouseleave", start);

  toastRoot().appendChild(el);
  start();
  return close;
}

/**
 * Asks a yes/no question in a site-styled dialog. Resolves true for confirm, false for cancel,
 * Escape or a click outside the box.
 */
export function confirmDialog(message, {
  title = "Are you sure?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
} = {}) {
  ensureStyles();
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const overlay = document.createElement("div");
    overlay.className = "notify-overlay";
    overlay.innerHTML = `<div class="notify-dialog" role="alertdialog" aria-modal="true"
        aria-labelledby="notify-title" aria-describedby="notify-message">
      <h2 id="notify-title"></h2>
      <p id="notify-message"></p>
      <div class="notify-actions">
        <button type="button" class="notify-btn" data-answer="no"></button>
        <button type="button" class="notify-btn ${danger ? "danger" : "primary"}" data-answer="yes"></button>
      </div>
    </div>`;
    overlay.querySelector("h2").textContent = title;
    overlay.querySelector("p").textContent = message;
    const cancelBtn = overlay.querySelector('[data-answer="no"]');
    const confirmBtn = overlay.querySelector('[data-answer="yes"]');
    cancelBtn.textContent = cancelLabel;
    confirmBtn.textContent = confirmLabel;

    const finish = (answer) => {
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      if (opener && typeof opener.focus === "function") opener.focus();
      resolve(answer);
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); finish(false); }
      if (e.key === "Tab") { // keep focus on the two buttons
        e.preventDefault();
        (document.activeElement === cancelBtn ? confirmBtn : cancelBtn).focus();
      }
    };

    cancelBtn.addEventListener("click", () => finish(false));
    confirmBtn.addEventListener("click", () => finish(true));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) finish(false); });
    document.addEventListener("keydown", onKey, true);

    document.body.appendChild(overlay);
    // Start on Cancel for destructive actions, so Enter does not delete by accident.
    (danger ? cancelBtn : confirmBtn).focus();
  });
}

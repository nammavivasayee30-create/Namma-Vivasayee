// In-browser preview only: a "Demo inbox" standing in for the email and SMS that the real server sends.
// The OTP is never shown on the sign-in screens; testers read it here, as they would read their email or SMS.
const KEY = "nv_demo_inbox_v1";
const EVT = "nv-demo-inbox";

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 40))); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EVT));
};

export const demoInbox = {
  list: read,
  unread: () => read().filter((m) => !m.read).length,
  add: ({ channel, to, subject, text }) => {
    write([{ id: `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`, channel, to, subject, text, at: new Date().toISOString(), read: false }, ...read()]);
  },
  markAllRead: () => write(read().map((m) => ({ ...m, read: true }))),
  clear: () => write([]),
  subscribe: (fn) => {
    const h = () => fn(read());
    window.addEventListener(EVT, h);
    window.addEventListener("storage", h);
    return () => { window.removeEventListener(EVT, h); window.removeEventListener("storage", h); };
  },
};

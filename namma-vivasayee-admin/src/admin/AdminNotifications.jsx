import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../api/admin.js";
import { IBell, IMail, IFlame, ICalendar, IUsers, ITag, ICheck } from "../components/Icons.jsx";

const TYPE_ICONS = {
  video: IFlame,
  booking: ICalendar,
  farmer: IUsers,
  promo: ITag,
  message: IMail,
};

export default function AdminNotifications() {
  const [tab, setTab] = useState("all"); // 'all' | 'unread' | 'messages'
  const [notifications, setNotifications] = useState([]);
  const [messages, setMessages] = useState([]);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      if (adminAPI.getNotifications) {
        const r = await adminAPI.getNotifications();
        setNotifications(r.items || []);
      }
      const msgRes = await adminAPI.list("messages");
      setMessages(msgRes.items || []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    try {
      if (adminAPI.markNotificationRead) {
        await adminAPI.markNotificationRead(id);
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (e) {
      setError(e.message);
    }
  };

  const markAllRead = async () => {
    try {
      if (adminAPI.markAllNotificationsRead) {
        await adminAPI.markAllNotificationsRead();
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setToast("All notifications marked as read.");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const shown = tab === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="adm-stack">
      <div className="appr-header">
        <div>
          <h2 className="appr-header__title">Notifications & System Messages</h2>
          <p className="appr-header__sub">
            Real-time activity alerts across Trending Vivasayee, Farmer Registrations, Book My Slot, and Promotions.
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead}>
            <ICheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <div className="adm-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className="adm-tab"
          onClick={() => setTab("all")}
        >
          All Activity ({notifications.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "unread"}
          className="adm-tab"
          onClick={() => setTab("unread")}
        >
          Unread Alerts {unreadCount > 0 && <span className="adm-badge-count">{unreadCount}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "messages"}
          className="adm-tab"
          onClick={() => setTab("messages")}
        >
          User Enquiries & Messages ({messages.length})
        </button>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error" role="alert">{error}</p>}

      {tab !== "messages" ? (
        <div className="adm-notif-list">
          {shown.map((n) => {
            const Icon = TYPE_ICONS[n.type] || IBell;
            return (
              <div key={n.id} className={`adm-notif-item ${!n.read ? "is-unread" : ""}`}>
                <div className={`adm-notif-icon adm-notif-icon--${n.type}`}>
                  <Icon size={18} />
                </div>
                <div className="adm-notif-content">
                  <div className="adm-notif-top">
                    <strong>{n.title}</strong>
                    <span className="adm-notif-time">{n.time || (n.created_at ? new Date(n.created_at).toLocaleString("en-IN") : "Just now")}</span>
                  </div>
                  <p className="adm-notif-msg">{n.message}</p>
                  <div className="adm-notif-actions">
                    {n.link && (
                      <Link to={n.link} className="btn btn-sm btn-outline" style={{ fontSize: "12px", padding: "2px 10px", minHeight: "28px" }}>
                        View / Action
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ fontSize: "12px", background: "none", border: "0", color: "var(--muted)", textDecoration: "underline", padding: "0 6px" }}
                        onClick={() => markRead(n.id)}
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {shown.length === 0 && (
            <div className="appr-empty">
              <IBell size={36} />
              <p>No {tab === "unread" ? "unread" : ""} notifications right now.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Sender Name</th>
                <th>Contact</th>
                <th>Topic</th>
                <th>Message</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr key={m.id}>
                  <td className="mono">{m.id}</td>
                  <td><strong>{m.name}</strong></td>
                  <td>
                    <div>{m.email}</div>
                    <div className="adm-sub mono">{m.phone}</div>
                  </td>
                  <td><span className="adm-pill">{m.topic || "General"}</span></td>
                  <td className="adm-wrap">{m.message}</td>
                  <td>{m.created_at ? new Date(m.created_at).toLocaleDateString("en-IN") : "—"}</td>
                </tr>
              ))}
              {messages.length === 0 && <tr><td colSpan={6} className="adm-empty">No messages received.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

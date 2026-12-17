// Where the public app lives, seen from this separate admin portal (which runs on its own address).
// "/" here would be the admin portal itself, so "View app" must point at the user app's own address.
// Set VITE_APP_URL in nv-admin/.env when the user app is deployed (for example https://nammavivasayee.in).
export const APP_URL = import.meta.env.VITE_APP_URL || "http://localhost:5173/";
// The public website (same backend, same accounts, managed by this same admin portal).
// Set VITE_WEBSITE_URL when the website is deployed (for example https://www.nammavivasayee.in).
export const WEBSITE_URL = import.meta.env.VITE_WEBSITE_URL || "http://localhost:5175/";
export const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || "/admin";

import { http, unwrap, API_MODE } from "./http.js";

// Uzhavar Mitra — the Namma Vivasayee farming assistant.
// Live mode: POST /api/assistant/chat on the Go/Gin server (Claude + Google Weather + the app's database).
// In-browser mode: the preview path in assistant/previewChat.js.
export const assistantAPI = {
  chat: async ({ messages, lang, location, user, onText, signal }) => {
    if (API_MODE === "live") {
      return unwrap(http.post("/api/assistant/chat", { messages, lang, location }, { signal, timeout: 120000 }), "The assistant could not answer right now");
    }
    const { previewChat } = await import("../assistant/previewChat.js");
    return previewChat({ messages, lang, user, onText, signal });
  },
};

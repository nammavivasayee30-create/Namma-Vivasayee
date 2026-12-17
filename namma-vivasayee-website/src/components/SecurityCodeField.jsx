// Security code for website forms that send to the server (Trending upload, contact).
// The picture and the check both come from the server, and capital and small letters must match exactly.
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { authAPI } from "../services/api";

export function useSecurityCode() {
  const [cap, setCap] = useState(null);
  const [value, setValue] = useState("");
  const reload = useCallback(async () => {
    setValue("");
    try { setCap(await authAPI.captcha()); } catch { setCap(null); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return {
    image: cap?.image || "",
    value,
    setValue,
    reload,
    payload: () => ({ captcha_id: cap?.captchaId || cap?.id || cap?.captcha_id || "", captcha: value.trim() }),
  };
}

export default function SecurityCodeField({ sc, id = "sec-code", invalid = false }) {
  return (
    <div>
      <label htmlFor={id} className="nv-label">Security code</label>
      <div className="mb-2 flex items-center gap-3">
        {sc.image ? (
          <img src={sc.image} alt="Security code" className="h-12 rounded-xl border border-emerald-900/15 bg-emerald-50" />
        ) : (
          <div className="h-12 w-40 animate-pulse rounded-xl bg-emerald-50" />
        )}
        <button type="button" onClick={sc.reload} className="nv-btn-outline !px-3 !py-2.5" title="Show a new code">
          <RefreshCw className="h-4 w-4" />
          <span className="sr-only">Show a new code</span>
        </button>
      </div>
      <input
        id={id}
        type="text"
        required
        value={sc.value}
        onChange={(e) => sc.setValue(e.target.value)}
        placeholder="Type it exactly: capital and small letters count"
        className={`nv-input font-mono tracking-wider sm:max-w-xs ${invalid ? "!border-red-400" : ""}`}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={8}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { vivasayamAPI } from "../services/api";

let memCache = null;
let inflight = null;

export function useVivasayam() {
  const [data, setData] = useState(memCache);
  const [loading, setLoading] = useState(!memCache);
  const [error, setError] = useState("");

  const load = useCallback((force = false) => {
    if (memCache && !force) {
      setData(memCache);
      setLoading(false);
      return Promise.resolve(memCache);
    }
    setLoading(true);
    setError("");
    if (!inflight || force) {
      inflight = vivasayamAPI
        .get()
        .then((d) => {
          memCache = d;
          return d;
        })
        .finally(() => {
          inflight = null;
        });
    }
    return inflight
      .then((d) => {
        setData(d);
        setLoading(false);
        return d;
      })
      .catch((e) => {
        setError(e?.message || "Could not load agricultural data");
        setLoading(false);
        return null;
      });
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  return { data, loading, error, reload: () => load(true) };
}

import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { SmartSearchResponse } from '../types';

export const MIN_QUERY_LENGTH = 2;

/**
 * Machine-learning search over posts (GET /api/posts/search).
 * Waits until the user stops typing, and ignores answers to searches that are already out of date.
 */
export function useSmartSearch(query: string, postType?: string, debounceMs = 350) {
  const trimmed = query.trim();
  const active = trimmed.length >= MIN_QUERY_LENGTH;
  const [response, setResponse] = useState<SmartSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  useEffect(() => {
    if (!active) {
      latestRequest.current += 1;
      setResponse(null);
      setLoading(false);
      setError(null);
      return;
    }

    const requestId = ++latestRequest.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get<SmartSearchResponse>('/posts/search', {
          params: { q: trimmed, postType, limit: 10, relatedLimit: 5 },
        });
        if (requestId !== latestRequest.current) return; // a newer search has started
        setResponse(res.data);
        setError(null);
      } catch (err: any) {
        if (requestId !== latestRequest.current) return;
        setResponse(null);
        setError(err?.response?.data?.error || 'Search is not available right now. Please try again.');
      } finally {
        if (requestId === latestRequest.current) setLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [trimmed, postType, active, debounceMs]);

  return { active, loading, error, response };
}

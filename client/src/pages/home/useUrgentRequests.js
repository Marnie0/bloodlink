import { useEffect, useState } from 'react';

// The Home "urgent" card: GET /api/requests?urgent=1&limit=3 (public, no login).
// { phase: 'loading' | 'ready' | 'error', requests }
export function useUrgentRequests() {
  const [state, setState] = useState({ phase: 'loading', requests: [] });

  useEffect(() => {
    let active = true;
    fetch('/api/requests?urgent=1&limit=3')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((body) => active && setState({ phase: 'ready', requests: body.data }))
      .catch(() => active && setState({ phase: 'error', requests: [] }));
    return () => {
      active = false;
    };
  }, []);

  return state;
}

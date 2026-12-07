import { useEffect, useState } from 'react';
// The Home numbers from GET /api/stats/public (public, no login):
// { donors, verifiedDonors, activeRequests, partnerHospitals, activeByType }.
// null until they arrive, and stays null if the request fails: the page then shows "—".
export function usePublicStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let active = true;
    fetch('/api/stats/public')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((body) => active && setStats(body.data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return stats;
}

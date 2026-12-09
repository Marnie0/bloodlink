import { useEffect, useState } from 'react';

// Partner hospitals from GET /api/hospitals (public, no login).
// Home and the header search share one request: the first caller starts it, the rest reuse it.
let request = null;

function loadPartnerHospitals() {
  request ??= fetch('/api/hospitals')
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((body) => body.data.hospitals)
    .catch((error) => {
      request = null; // a failed load is tried again next time, not remembered
      throw error;
    });
  return request;
}

// { hospitals, status }: status is 'loading', 'ready' or 'error'.
// Pass enabled = false to wait (the header search only loads once someone opens it).
export function usePartnerHospitals(enabled = true) {
  const [state, setState] = useState({ hospitals: [], status: 'loading' });

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    loadPartnerHospitals().then(
      (hospitals) => active && setState({ hospitals, status: 'ready' }),
      () => active && setState({ hospitals: [], status: 'error' }),
    );
    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}

// "مدينة نصر، القاهرة". A hospital added without an area gets its governorate as the area,
// so show it once instead of "القاهرة، القاهرة".
export function hospitalPlace({ area, governorate }) {
  return area && area !== governorate ? `${area}، ${governorate}` : governorate;
}

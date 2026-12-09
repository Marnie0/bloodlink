import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  confirmHospitalPaper,
  fetchHospitalToday,
  fetchPendingPapers,
  recordOutcome,
  rejectHospitalPaper,
  scanAppointment,
} from './hospitalApi';
import { HospitalContext } from './hospitalContextValue';

// Shared by the portal pages (dashboard and papers): one load for both,
// so the side menu's papers badge is right on either page.
export function HospitalProvider({ children }) {
  const [today, setToday] = useState(null); // { hospital, staff, kpis, appointments, pendingPapers }
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { invalidateSession } = useAuth();

  const loadAll = useCallback(async () => {
    try {
      const [todayData, papersData] = await Promise.all([fetchHospitalToday(), fetchPendingPapers()]);
      setToday(todayData);
      setPapers(papersData.papers ?? []);
      setError('');
    } catch (err) {
      // The session ended: ProtectedRoute sends the user to the login page
      if (err.status === 401) invalidateSession();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [invalidateSession]);

  const reload = useCallback(() => {
    setLoading(true);
    return loadAll();
  }, [loadAll]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state changes after the await, not during the effect
    loadAll();
  }, [loadAll]);

  // New appointments arrive while the page is open: take the day again (quietly) when the staff come back to the tab
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') loadAll();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [loadAll]);

  // Saving an outcome changes the counters and the list, so take the day again from the server
  const saveOutcome = useCallback(async (code, outcome) => {
    const appointment = await recordOutcome(code, outcome);
    // The outcome is saved. If only the refresh fails, don't report the save as failed
    // (the staff would try again and get "already recorded").
    try {
      setToday(await fetchHospitalToday());
    } catch (err) {
      if (err.status === 401) invalidateSession();
    }
    return appointment;
  }, [invalidateSession]);

  const removePaper = useCallback((paperId, remainingCount) => {
    setPapers((prev) => prev.filter((paper) => paper.id !== paperId));
    setToday((prev) => prev && { ...prev, pendingPapers: remainingCount });
  }, []);

  const confirmPaper = useCallback(
    async (paperId) => {
      const result = await confirmHospitalPaper(paperId);
      removePaper(paperId, result.remainingCount);
      return result;
    },
    [removePaper],
  );

  const rejectPaper = useCallback(
    async (paperId, reason) => {
      const result = await rejectHospitalPaper(paperId, reason);
      removePaper(paperId, result.remainingCount);
      return result;
    },
    [removePaper],
  );

  const value = useMemo(
    () => ({
      hospital: today?.hospital ?? null,
      staff: today?.staff ?? null,
      kpis: today?.kpis ?? null,
      appointments: today?.appointments ?? [],
      pendingCount: today?.pendingPapers ?? papers.length,
      papers,
      loading,
      error,
      reload,
      scanAppointment,
      saveOutcome,
      confirmPaper,
      rejectPaper,
    }),
    [today, papers, loading, error, reload, saveOutcome, confirmPaper, rejectPaper],
  );

  return <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>;
}

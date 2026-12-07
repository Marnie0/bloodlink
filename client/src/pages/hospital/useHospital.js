import { useContext } from 'react';
import { HospitalContext } from './hospitalContextValue';

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) {
    throw new Error('useHospital must be used inside <HospitalProvider>');
  }
  return ctx;
}

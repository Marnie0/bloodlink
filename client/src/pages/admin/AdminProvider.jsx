import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AdminContext } from './AdminContext';
import { reviewRecord, unbanUser } from './adminApi';
import { useAdminQuery } from './useAdminQuery';

export default function AdminProvider({ children }) {
  const overview = useAdminQuery('overview');
  const { invalidateSession } = useAuth();
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState([]);
  const locks = useRef(new Set());
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function mutate(key, operation, message) {
    if (locks.current.has(key)) throw new Error('الإجراء السابق ما زال قيد التنفيذ.');
    locks.current.add(key);
    setPending([...locks.current]);
    try {
      await operation();
      setNotice(message);
      overview.refresh();
    } catch (error) {
      if (error.status === 401) invalidateSession();
      throw error;
    } finally {
      locks.current.delete(key);
      setPending([...locks.current]);
    }
  }
  const decide = (resource, id, status, note) =>
    mutate(
      `${resource}:${id}`,
      () => reviewRecord(resource, id, status, note),
      status === 'warned'
        ? 'تم تسجيل التنبيه في سجل الحساب؛ لم يُرسل إشعار خارجي.'
        : 'تم حفظ قرار المراجعة بنجاح.',
    );
  const unban = (id, note) =>
    mutate(`bans:${id}`, () => unbanUser(id, note), 'تم إلغاء الحظر وتسجيل السبب بنجاح.');
  return (
    <AdminContext.Provider value={{ overview, notice, pending, decide, unban }}>
      {children}
    </AdminContext.Provider>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from '@/context/AuthContext';
import { loginRequest, logoutRequest, meRequest, signupRequest } from '@/pages/auth/auth';

// The login lives in an httpOnly cookie that only the server can read, so nothing is saved here.
// loading = true until we've asked the server who is logged in (once, when the app opens).
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    meRequest()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {}) // offline or server down: treat as a visitor for now
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const invalidateSession = useCallback(() => setUser(null), []);

  // Register doesn't set the cookie, so log in right after with the same email and password.
  async function register(values) {
    await signupRequest(values);
    const loggedIn = await loginRequest({ email: values.email, password: values.password });
    setUser(loggedIn);
    return loggedIn;
  }

  async function login({ email, password }) {
    const loggedIn = await loginRequest({ email, password });
    setUser(loggedIn);
    return loggedIn;
  }

  async function logout() {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext value={{ user, loading, login, logout, register, invalidateSession }}>
      {children}
    </AuthContext>
  );
}

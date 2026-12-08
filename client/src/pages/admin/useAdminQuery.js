import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getAdminData, resourcePath } from './adminApi';

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
export function useAdminQuery(resource, params = {}, enabled = true) {
  const { invalidateSession } = useAuth();
  const path = resourcePath(resource, params);
  const [version, setVersion] = useState(0);
  const key = `${path}:${version}`;
  const [state, setState] = useState({ key: '', data: null, error: null });
  const refresh = useCallback(() => setVersion((value) => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    getAdminData(resource, path, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ key, data, error: null });
      },
      (error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) invalidateSession();
        setState({ key, data: null, error });
      },
    );
    return () => controller.abort();
  }, [resource, path, key, enabled, invalidateSession]);
  const current = state.key === key;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: enabled && !current,
    refresh,
  };
}

export function useAdminList(resource, initialStatus = 'pending') {
  const [filters, setFilters] = useState({ query: '', status: initialStatus, type: 'all', page: 1 });
  const search = useDebouncedValue(filters.query);
  const result = useAdminQuery(resource, {
    search,
    status: resource === 'bans' ? undefined : filters.status,
    type: resource === 'papers' ? filters.type : undefined,
    page: filters.page,
    limit: 5,
  });
  const lastPage = Math.max(1, result.data?.pagination.totalPages || 1);
  useEffect(() => {
    if (result.data && filters.page > lastPage) {
      queueMicrotask(() => setFilters((old) => ({ ...old, page: lastPage })));
    }
  }, [result.data, filters.page, lastPage]);
  const change = (field, value) =>
    setFilters((old) => ({ ...old, [field]: value, page: field === 'page' ? value : 1 }));
  return {
    ...result,
    loading: result.loading || search !== filters.query,
    ...filters,
    setQuery: (value) => change('query', value),
    setStatus: (value) => change('status', value),
    setType: (value) => change('type', value),
    setPage: (value) => change('page', value),
  };
}

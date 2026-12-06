import { useEffect, useState } from 'react';

export function useModule(load, onExpired) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    load(request.signal)
      .then((next) => {
        if (!request.signal.aborted) setData(next);
      })
      .catch((failure) => {
        if (request.signal.aborted) return;
        if (failure.status === 401) onExpired();
        else setError(failure.message);
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [load, onExpired, revision]);

  function refresh() {
    setError('');
    setLoading(true);
    setRevision((current) => current + 1);
  }

  async function save(operation, message) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await operation();
      setNotice(message);
      refresh();
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return { data, loading, busy, error, notice, refresh, save };
}

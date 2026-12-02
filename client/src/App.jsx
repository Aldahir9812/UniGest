import { useEffect, useState } from 'react';

const statusMessages = {
  loading: 'Verificando la conexión…',
  available: 'La API está disponible.',
  unavailable: 'No se pudo conectar con la API.',
};

export default function App() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 5000);
    let mounted = true;

    async function checkStatus() {
      try {
        const response = await fetch('/api/status', {
          cache: 'no-store',
          signal: request.signal,
        });
        const data = response.ok ? await response.json() : null;
        if (mounted) {
          setStatus(data?.status === 'UP' ? 'available' : 'unavailable');
        }
      } catch {
        if (mounted) {
          setStatus('unavailable');
        }
      } finally {
        clearTimeout(timeout);
      }
    }

    checkStatus();
    return () => {
      mounted = false;
      clearTimeout(timeout);
      request.abort();
    };
  }, [attempt]);

  function retry() {
    setStatus('loading');
    setAttempt((previous) => previous + 1);
  }

  return (
    <>
      <header className="app-header">
        <div className="container py-3 fw-semibold">UniGest</div>
      </header>
      <main className="container py-5">
        <h1 className="display-5 fw-bold mb-3">Recursos universitarios</h1>
        <p className="lead mb-5">Gestión de inventario, préstamos y devoluciones.</p>
        <section className="status-panel p-4" aria-labelledby="status-title">
          <h2 id="status-title" className="h5">Estado del servicio</h2>
          <p className="mb-0" role="status">{statusMessages[status]}</p>
          {status === 'unavailable' && (
            <button type="button" className="btn btn-outline-primary mt-3" onClick={retry}>
              Reintentar conexión
            </button>
          )}
        </section>
      </main>
    </>
  );
}

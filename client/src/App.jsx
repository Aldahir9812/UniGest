import { useCallback, useEffect, useState } from 'react';
import { requestJson } from './api.js';
import CategoryCatalog from './CategoryCatalog.jsx';
import Inventory from './Inventory.jsx';
import LoanDesk from './LoanDesk.jsx';
import Reports from './Reports.jsx';
import ServiceStatus from './ServiceStatus.jsx';
import UserManagement from './UserManagement.jsx';

function LoginForm({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError('');
    try {
      onLogin(await requestJson('/api/auth/login', {
        method: 'POST',
        body: { email: fields.get('email').trim(), password: fields.get('password') },
      }));
    } catch (failure) {
      setError(failure.status === 401 ? 'Correo o contraseña incorrectos.' : failure.message);
      form.elements.password.value = '';
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="status-panel p-4 mb-4" onSubmit={submit}>
      <h2 className="h5 mb-3">Iniciar sesión</h2>
      <label className="form-label" htmlFor="email">Correo electrónico</label>
      <input className="form-control mb-3" id="email" name="email" type="email"
        autoComplete="username" maxLength={254} required />
      <label className="form-label" htmlFor="password">Contraseña</label>
      <input className="form-control mb-3" id="password" name="password" type="password"
        autoComplete="current-password" maxLength={72} required />
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
    </form>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState('inventory');
  const admin = session?.roles.includes('SUPERADMIN');
  const canChangeStatus = admin || session?.roles.includes('RESOURCE_MANAGER');
  const pages = [
    ['inventory', 'Inventario', true],
    ['loans', canChangeStatus ? 'Préstamos e historial' : 'Mis préstamos', true],
    ['categories', 'Categorías', admin],
    ['users', 'Usuarios', admin],
    ['reports', 'Reportes', admin],
  ];

  const expireSession = useCallback(() => {
    setSession(null);
    setNotice('Tu sesión expiró. Vuelve a iniciar sesión.');
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(expireSession, session.expiresIn * 1000);
    return () => clearTimeout(timer);
  }, [session, expireSession]);

  function login(nextSession) {
    setNotice('');
    setPage('inventory');
    setSession(nextSession);
  }

  return (
    <>
      <header className="app-header">
        <div className="container d-flex flex-wrap align-items-center justify-content-between gap-3 py-3">
          <span className="fw-semibold">UniGest</span>
          {session && (
            <div className="d-flex flex-wrap align-items-center gap-3">
              <span className="text-break">{session.email}</span>
              <button type="button" className="btn btn-sm btn-outline-light" onClick={() => setSession(null)}>
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="container py-5">
        <h1 className="display-5 fw-bold mb-3">Recursos universitarios</h1>
        {!session && (
          <>
            {notice && <p role="status">{notice}</p>}
            <LoginForm onLogin={login} />
            <ServiceStatus />
          </>
        )}
        {session && (
          <nav className="nav nav-pills gap-2 mb-4" aria-label="Secciones de UniGest">
            {pages.filter(([, , allowed]) => allowed).map(([id, label]) => (
              <button key={id} type="button" className={`nav-link ${page === id ? 'active' : ''}`}
                aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}>
                {label}
              </button>
            ))}
          </nav>
        )}
        {session && page === 'inventory' && (
          <Inventory token={session.accessToken} admin={admin} canChangeStatus={canChangeStatus}
            onExpired={expireSession} onCategories={() => setPage('categories')} />
        )}
        {session && page === 'loans' && (
          <LoanDesk token={session.accessToken} staff={canChangeStatus} onExpired={expireSession} />
        )}
        {admin && page === 'categories' && (
          <CategoryCatalog token={session.accessToken} onExpired={expireSession} />
        )}
        {admin && page === 'users' && (
          <UserManagement token={session.accessToken} onExpired={expireSession} />
        )}
        {admin && page === 'reports' && (
          <Reports token={session.accessToken} onExpired={expireSession} />
        )}
      </main>
    </>
  );
}

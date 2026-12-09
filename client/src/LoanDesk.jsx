import { useCallback, useState } from 'react';
import { requestJson } from './api.js';
import ModuleFeedback from './ModuleFeedback.jsx';
import { useModule } from './useModule.js';

const paths = { loans: '/api/loans', resources: '/api/resources', borrowers: '/api/loans/borrowers' };
const statuses = { ACTIVE: 'Activo', OVERDUE: 'Vencido', RETURNED: 'Devuelto' };
const campusZone = 'America/Mexico_City';
const clock = new Intl.DateTimeFormat('es-MX', { timeZone: campusZone, dateStyle: 'short', timeStyle: 'short' });
const calendar = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', dateStyle: 'medium' });
const dates = new Intl.DateTimeFormat('en', { timeZone: campusZone, day: '2-digit', month: '2-digit', year: 'numeric' });

function today() {
  const fields = Object.fromEntries(dates.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export default function LoanDesk({ token, staff, onExpired }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const load = useCallback(async (signal) => {
    const options = { token, signal };
    const [loans, resources, borrowers] = await Promise.all([
      requestJson(paths.loans, options),
      staff ? requestJson(paths.resources, options) : [],
      staff ? requestJson(paths.borrowers, options) : [],
    ]);
    return { loans, available: resources.filter((item) => item.status === 'AVAILABLE'), borrowers };
  }, [token, staff]);
  const module = useModule(load, onExpired);
  const { loans = [], available = [], borrowers = [] } = module.data ?? {};
  const needle = query.trim().toLowerCase();
  const visible = loans.filter((item) => (!filter || item.status === filter) &&
    `${item.resourceCode} ${item.resourceName} ${item.borrower}`.toLowerCase().includes(needle));
  const locked = module.loading || module.busy;

  function issue(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    return module.save(async () => {
      await requestJson(paths.loans, {
        method: 'POST', token,
        body: {
          resourceId: Number(fields.get('resource')),
          borrowerId: Number(fields.get('borrower')),
          dueOn: fields.get('dueOn'),
        },
      });
      form.reset();
      setQuery('');
      setFilter('');
    }, 'Préstamo registrado.');
  }

  function receive(item) {
    if (!window.confirm(`¿Registrar la devolución de «${item.resourceCode}»?`)) return;
    return module.save(() => requestJson(`${paths.loans}/${item.id}/return`, {
      method: 'POST', token,
    }), 'Devolución registrada.');
  }

  return (
    <section aria-labelledby="loans-title">
      <div className="d-flex justify-content-between flex-wrap align-items-center gap-2 mb-3">
        <h2 id="loans-title" className="h4 mb-0">{staff ? 'Préstamos e historial' : 'Mis préstamos'}</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={module.refresh} disabled={locked}>
          Actualizar préstamos
        </button>
      </div>
      <ModuleFeedback {...module} />
      {staff && module.data && (
        available.length > 0 && borrowers.length > 0
          ? <form className="status-panel p-4 mb-4" onSubmit={issue}>
            <h3 className="h5">Registrar préstamo</h3>
            <fieldset disabled={locked}>
              <label className="form-label" htmlFor="loan-resource">Recurso disponible</label>
              <select className="form-select mb-3" id="loan-resource" name="resource" required>
                <option value="">Selecciona un recurso</option>
                {available.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
              </select>
              <label className="form-label" htmlFor="loan-borrower">Usuario universitario</label>
              <select className="form-select mb-3" id="loan-borrower" name="borrower" required>
                <option value="">Selecciona a la persona</option>
                {borrowers.map((user) => <option key={user.id} value={user.id}>{user.email}</option>)}
              </select>
              <label className="form-label" htmlFor="loan-due">Fecha límite</label>
              <input className="form-control mb-3" id="loan-due" name="dueOn" type="date" min={today()} required />
              <button className="btn btn-primary">Registrar préstamo</button>
            </fieldset>
          </form>
          : <p>Para registrar un préstamo necesitas un recurso disponible y un usuario universitario activo.</p>
      )}
      {module.data && (
        <>
          <div className="row gy-2 mb-3">
            <div className="col-sm-7">
              <label className="form-label" htmlFor="loan-search">Buscar por recurso o correo</label>
              <input className="form-control" id="loan-search" type="search" value={query}
                onChange={(event) => setQuery(event.target.value)} />
            </div>
            <div className="col-sm-5">
              <label className="form-label" htmlFor="loan-filter">Estado</label>
              <select className="form-select" id="loan-filter" value={filter}
                onChange={(event) => setFilter(event.target.value)}>
                <option value="">Todos los estados</option>
                {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
          {visible.length === 0 ? <p>No hay préstamos para mostrar.</p> : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <caption className="visually-hidden">Historial de préstamos</caption>
                <thead><tr>
                  <th scope="col">Recurso</th>{staff && <th scope="col">Usuario</th>}
                  <th scope="col">Préstamo</th><th scope="col">Fecha límite</th><th scope="col">Devolución</th>
                  <th scope="col">Estado</th>{staff && <th scope="col">Acciones</th>}
                </tr></thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <th scope="row" className="text-break">{item.resourceCode} · {item.resourceName}</th>
                      {staff && <td className="text-break">{item.borrower}</td>}
                      <td>{clock.format(new Date(item.loanedAt))}
                        {staff && <div className="small text-body-secondary text-break">{item.issuer}</div>}
                      </td>
                      <td>{calendar.format(new Date(item.dueOn))}</td>
                      <td>{item.returnedAt ? clock.format(new Date(item.returnedAt)) : 'Pendiente'}
                        {staff && item.receiver && <div className="small text-body-secondary text-break">{item.receiver}</div>}
                      </td>
                      <td>{statuses[item.status]}</td>
                      {staff && <td>{item.status !== 'RETURNED' && (
                        <button type="button" className="btn btn-sm btn-outline-primary" disabled={locked}
                          aria-label={`Registrar devolución de ${item.resourceCode}`} onClick={() => receive(item)}>
                          Registrar devolución
                        </button>
                      )}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

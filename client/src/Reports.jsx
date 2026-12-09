import { useCallback } from 'react';
import { requestJson } from './api.js';
import ModuleFeedback from './ModuleFeedback.jsx';
import { useModule } from './useModule.js';

const metrics = {
  totalResources: 'Total de recursos',
  available: 'Disponibles',
  maintenance: 'En mantenimiento',
  onLoan: 'En préstamo',
  overdue: 'Préstamos vencidos',
  returned: 'Devoluciones registradas',
};

export default function Reports({ token, onExpired }) {
  const load = useCallback((signal) => requestJson('/api/reports/summary', { token, signal }), [token]);
  const module = useModule(load, onExpired);

  return (
    <section aria-labelledby="reports-title">
      <div className="d-flex justify-content-between flex-wrap align-items-center gap-2 mb-3">
        <h2 id="reports-title" className="h4 mb-0">Reportes</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={module.refresh} disabled={module.loading}>
          Actualizar reporte
        </button>
      </div>
      <ModuleFeedback {...module} />
      {module.data && (
        <dl className="row g-3">
          {Object.entries(metrics).map(([key, label]) => (
            <div key={key} className="col-12 col-sm-6 col-lg-4">
              <div className="status-panel p-3 h-100">
                <dt>{label}</dt>
                <dd className="h3 mb-0">{module.data[key]}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

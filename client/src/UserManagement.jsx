import { useCallback, useState } from 'react';
import { requestJson } from './api.js';
import ModuleFeedback from './ModuleFeedback.jsx';
import { useModule } from './useModule.js';

const path = '/api/users';
const roles = {
  SUPERADMIN: 'SuperAdmin',
  UNIVERSITY_USER: 'Usuario universitario',
  RESOURCE_MANAGER: 'Responsable de recursos',
};

export default function UserManagement({ token, onExpired }) {
  const [editing, setEditing] = useState(null);
  const load = useCallback((signal) => requestJson(path, { token, signal }), [token]);
  const module = useModule(load, onExpired);
  const locked = module.busy || module.loading;

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const role = fields.get('role');
    const password = fields.get('password');
    const body = editing
      ? { role, enabled: fields.has('enabled'), password: password || null }
      : { role, email: fields.get('email').trim(), password };
    return module.save(async () => {
      await requestJson(editing ? `${path}/${editing.id}` : path, { method: editing ? 'PUT' : 'POST', token, body });
      form.reset();
      setEditing(null);
    }, editing ? 'Cuenta actualizada.' : 'Cuenta creada.');
  }

  return (
    <section aria-labelledby="users-title">
      <div className="d-flex justify-content-between flex-wrap align-items-center gap-2 mb-3">
        <h2 id="users-title" className="h4 mb-0">Usuarios</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={module.refresh} disabled={locked}>
          Actualizar usuarios
        </button>
      </div>
      <ModuleFeedback {...module} />
      <form key={editing?.id ?? 'create'} className="status-panel p-4 mb-4" onSubmit={submit}>
        <h3 className="h5">{editing ? 'Editar cuenta' : 'Nueva cuenta'}</h3>
        <fieldset disabled={locked}>
          {editing ? <p className="text-break">{editing.email}</p> : (
            <>
              <label className="form-label" htmlFor="account-email">Correo de la cuenta</label>
              <input className="form-control mb-3" id="account-email" name="email" type="email" maxLength={254} required />
            </>
          )}
          <label className="form-label" htmlFor="account-role">Rol</label>
          <select className="form-select mb-3" id="account-role" name="role" defaultValue={editing?.role ?? 'UNIVERSITY_USER'}>
            <option value="UNIVERSITY_USER">{roles.UNIVERSITY_USER}</option>
            <option value="RESOURCE_MANAGER">{roles.RESOURCE_MANAGER}</option>
          </select>
          <label className="form-label" htmlFor="account-password">{editing ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label>
          <input className="form-control" id="account-password" name="password" type="password" autoComplete="new-password"
            minLength={12} maxLength={72} required={!editing} aria-describedby="password-help" />
          <p id="password-help" className="form-text mb-3">Usa al menos 12 caracteres.</p>
          {editing && (
            <div className="form-check mb-3">
              <input className="form-check-input" id="account-enabled" name="enabled" type="checkbox" defaultChecked={editing.enabled} />
              <label className="form-check-label" htmlFor="account-enabled">Cuenta activa</label>
            </div>
          )}
          <button className="btn btn-primary me-2">Guardar cuenta</button>
          {editing && <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Cancelar</button>}
        </fieldset>
      </form>
      {module.data?.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <caption className="visually-hidden">Cuentas de UniGest</caption>
            <thead><tr><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
            <tbody>{module.data.map((user) => (
              <tr key={user.id}>
                <th scope="row" className="text-break">{user.email}</th>
                <td>{roles[user.role]}</td>
                <td>{user.enabled ? 'Activa' : 'Desactivada'}</td>
                <td>{user.role !== 'SUPERADMIN' && (
                  <button type="button" className="btn btn-sm btn-outline-primary" disabled={locked}
                    aria-label={`Editar cuenta de ${user.email}`}
                    onClick={() => setEditing(user)}>Editar</button>
                )}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

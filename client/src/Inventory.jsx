import { useEffect, useRef, useState } from 'react';
import { requestJson } from './api.js';

const path = '/api/resources';
const empty = { code: '', name: '', description: '', categoryId: '' };
const statusNames = { AVAILABLE: 'Disponible', MAINTENANCE: 'En mantenimiento', ON_LOAN: 'Prestado' };
const byName = (first, second) => first.name.localeCompare(second.name, 'es') || first.code.localeCompare(second.code);

function ResourceForm({ form, setForm, categories, editing, busy, focusTarget, onSave, onCancel }) {
  function field(name) {
    return {
      value: form[name],
      onChange: (event) => setForm((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  return (
    <form className="status-panel p-4 mb-4" onSubmit={onSave}>
      <h3 className="h5">{editing ? 'Editar recurso' : 'Nuevo recurso'}</h3>
      <fieldset disabled={busy}>
        <label className="form-label" htmlFor="resource-code">Código de inventario</label>
        <input id="resource-code" className="form-control mb-3" ref={focusTarget} maxLength={40}
          pattern="[A-Za-z0-9](?:[A-Za-z0-9_]|-){0,39}" title="Usa letras, números, guiones o guiones bajos."
          required {...field('code')} />
        <label className="form-label" htmlFor="resource-name">Nombre</label>
        <input id="resource-name" className="form-control mb-3" maxLength={100} required {...field('name')} />
        <label className="form-label" htmlFor="resource-category">Categoría</label>
        <select id="resource-category" className="form-select mb-3" required {...field('categoryId')}>
          <option value="">Selecciona una categoría</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <label className="form-label" htmlFor="resource-description">Descripción</label>
        <textarea id="resource-description" className="form-control mb-3" rows={3} maxLength={250}
          {...field('description')} />
        <button className="btn btn-primary me-2">Guardar recurso</button>
        {editing && <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancelar</button>}
      </fieldset>
    </form>
  );
}

export default function Inventory({ token, admin, canChangeStatus, onExpired, onCategories }) {
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [reload, setReload] = useState(0);
  const codeInput = useRef(null);

  useEffect(() => {
    const request = new AbortController();
    const options = { token, signal: request.signal };
    Promise.all([requestJson(path, options), admin ? requestJson('/api/categories', options) : []])
      .then(([items, catalog]) => {
        if (request.signal.aborted) return;
        setResources(items);
        setCategories(catalog);
      })
      .catch((failure) => {
        if (request.signal.aborted) return;
        if (failure.status === 401) onExpired();
        else setFeedback({ error: failure.message });
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [token, admin, onExpired, reload]);

  function refresh() {
    setLoading(true);
    setFeedback(null);
    setReload((previous) => previous + 1);
  }

  function reset() {
    setForm(empty);
    setEditing(null);
  }

  function edit(resource) {
    const { id, code, name, description, categoryId } = resource;
    setForm({ code, name, description, categoryId: String(categoryId) });
    setEditing(id);
    setFeedback(null);
    codeInput.current?.focus();
  }

  function replace(resource) {
    setResources((previous) => [...previous.filter(({ id }) => id !== resource.id), resource].sort(byName));
  }

  async function change(operation, message) {
    setBusy(true);
    setFeedback(null);
    try {
      await operation();
      setFeedback({ message });
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setFeedback({ error: failure.message });
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    return change(async () => {
      const item = await requestJson(editing ? `${path}/${editing}` : path, {
        method: editing ? 'PUT' : 'POST', token, body: { ...form, categoryId: Number(form.categoryId) },
      });
      replace(item);
      reset();
    }, editing ? 'Recurso actualizado.' : 'Recurso registrado.');
  }

  function updateStatus(resource) {
    const status = resource.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
    return change(async () => {
      replace(await requestJson(`${path}/${resource.id}/status`, { method: 'PATCH', token, body: { status } }));
    }, 'Disponibilidad actualizada.');
  }

  function remove(resource) {
    if (!window.confirm(`¿Eliminar el recurso «${resource.name}»?`)) return;
    return change(async () => {
      await requestJson(`${path}/${resource.id}`, { method: 'DELETE', token });
      setResources((previous) => previous.filter(({ id }) => id !== resource.id));
      if (editing === resource.id) reset();
    }, 'Recurso eliminado.');
  }

  return (
    <section aria-labelledby="resources-title">
      <div className="d-flex justify-content-between flex-wrap align-items-center gap-2 mb-3">
        <h2 id="resources-title" className="h4 mb-0">Inventario</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={refresh} disabled={loading || busy}>
          Actualizar inventario
        </button>
      </div>
      {feedback?.error && <p className="alert alert-danger" role="alert">{feedback.error}</p>}
      <p role="status" className={loading || feedback?.message ? '' : 'visually-hidden'}>
        {loading ? 'Cargando inventario…' : feedback?.message}
      </p>
      {admin && !loading && categories.length > 0 && (
        <ResourceForm form={form} setForm={setForm} categories={categories} editing={editing}
          busy={busy} focusTarget={codeInput} onSave={save} onCancel={reset} />
      )}
      {admin && !loading && !feedback?.error && categories.length === 0 && (
        <p>Crea una categoría para registrar recursos.{' '}
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={onCategories}>Ir a categorías</button>
        </p>
      )}
      {!loading && !feedback?.error && resources.length === 0 && <p>Todavía no hay recursos registrados.</p>}
      {resources.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <caption className="visually-hidden">Recursos registrados</caption>
            <thead>
              <tr>
                <th scope="col">Código</th><th scope="col">Recurso</th><th scope="col">Categoría</th>
                <th scope="col">Disponibilidad</th>{canChangeStatus && <th scope="col">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {resources.map((resource) => {
                const statusAction = resource.status === 'AVAILABLE' ? 'Marcar en mantenimiento' : 'Marcar disponible';
                return (
                  <tr key={resource.id}>
                    <th scope="row" className="text-break">{resource.code}</th>
                    <td className="text-break">{resource.name}
                      {resource.description && <div className="small text-body-secondary">{resource.description}</div>}
                    </td>
                    <td className="text-break">{resource.categoryName}</td>
                    <td>{statusNames[resource.status]}</td>
                    {canChangeStatus && (
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          {resource.status !== 'ON_LOAN' && (
                            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy || loading}
                              aria-label={`${statusAction}: ${resource.code}`} onClick={() => updateStatus(resource)}>
                              {statusAction}
                            </button>
                          )}
                          {admin && (
                            <>
                              <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy || loading}
                                aria-label={`Editar recurso ${resource.code}`} onClick={() => edit(resource)}>Editar</button>
                              {resource.status !== 'ON_LOAN' && (
                                <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy || loading}
                                  aria-label={`Eliminar recurso ${resource.code}`} onClick={() => remove(resource)}>
                                  Eliminar
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

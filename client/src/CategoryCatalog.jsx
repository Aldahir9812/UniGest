import { useEffect, useRef, useState } from 'react';
import { requestJson } from './api.js';

const emptyForm = { name: '', description: '' };
const catalogPath = '/api/categories';
const byName = (first, second) => first.name.localeCompare(second.name, 'es');

export default function CategoryCatalog({ token, onExpired }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const nameInput = useRef(null);

  useEffect(() => {
    const request = new AbortController();
    requestJson(catalogPath, { token, signal: request.signal })
      .then((data) => {
        if (!request.signal.aborted) setCategories(data);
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
  }, [token, onExpired, reload]);

  function beginEdit(category) {
    setEditing(category.id);
    setForm({ name: category.name, description: category.description });
    setError('');
    setNotice('');
    nameInput.current.focus();
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
  }

  function refresh() {
    setLoading(true);
    setError('');
    setNotice('');
    setReload((previous) => previous + 1);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await requestJson(editing ? `${catalogPath}/${editing}` : catalogPath, {
        method: editing ? 'PUT' : 'POST',
        token,
        body: form,
      });
      setCategories((previous) => [...previous.filter((item) => item.id !== saved.id), saved].sort(byName));
      setNotice(editing ? 'Categoría actualizada.' : 'Categoría creada.');
      resetForm();
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(category) {
    if (!window.confirm(`¿Eliminar la categoría «${category.name}»?`)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestJson(`${catalogPath}/${category.id}`, { method: 'DELETE', token });
      setCategories((previous) => previous.filter((item) => item.id !== category.id));
      if (editing === category.id) resetForm();
      setNotice('Categoría eliminada.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="catalog-title">
      <div className="d-flex justify-content-between flex-wrap align-items-center gap-2 mb-3">
        <h2 id="catalog-title" className="h4 mb-0">Categorías</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={refresh} disabled={loading || busy}>
          Actualizar lista
        </button>
      </div>
      <form className="status-panel p-4 mb-4" onSubmit={save}>
        <h3 className="h5">{editing ? 'Editar categoría' : 'Nueva categoría'}</h3>
        <fieldset disabled={busy || loading}>
          <label className="form-label" htmlFor="category-name">Nombre</label>
          <input ref={nameInput} className="form-control mb-3" id="category-name" maxLength={100}
            value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          <label className="form-label" htmlFor="category-description">Descripción</label>
          <textarea className="form-control mb-3" id="category-description" rows={3} maxLength={250}
            value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <button className="btn btn-primary me-2">Guardar categoría</button>
          {editing && <button type="button" className="btn btn-outline-secondary" onClick={resetForm}>Cancelar</button>}
        </fieldset>
      </form>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <p role="status" className={loading || notice ? '' : 'visually-hidden'}>{loading ? 'Cargando categorías…' : notice}</p>
      {!loading && !error && categories.length === 0 && <p>Todavía no hay categorías registradas.</p>}
      {categories.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <caption className="visually-hidden">Categorías registradas</caption>
            <thead>
              <tr><th scope="col">Nombre</th><th scope="col">Descripción</th><th scope="col">Acciones</th></tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <th scope="row" className="text-break">{category.name}</th>
                  <td className="text-break">{category.description}</td>
                  <td>
                    <div className="d-flex flex-wrap gap-2">
                      <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy || loading}
                        aria-label={`Editar ${category.name}`} onClick={() => beginEdit(category)}>Editar</button>
                      <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy || loading}
                        aria-label={`Eliminar ${category.name}`} onClick={() => remove(category)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

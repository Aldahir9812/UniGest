const errors = {
  400: 'Revisa los datos y vuelve a intentarlo.',
  401: 'Se necesita una sesión válida.',
  403: 'Tu cuenta no tiene permiso para esta operación.',
  404: 'El registro ya no está disponible.',
  409: 'Ya existe un registro con ese nombre.',
};

export async function requestJson(path, { method = 'GET', token, body, signal } = {}) {
  const headers = { Accept: 'application/json, application/problem+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, { method, headers, body: JSON.stringify(body), signal, cache: 'no-store' });
  } catch (failure) {
    if (signal?.aborted) throw failure;
    throw new Error('No se pudo conectar con la API.');
  }
  if (!response.ok) {
    const problem = response.status === 409 ? await response.json().catch(() => null) : null;
    const failure = new Error(problem?.detail || errors[response.status] || 'Ocurrió un error al procesar la solicitud.');
    failure.status = response.status;
    throw failure;
  }
  return response.status === 204 ? null : response.json();
}

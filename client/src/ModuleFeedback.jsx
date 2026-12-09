export default function ModuleFeedback({ loading, error, notice }) {
  const status = loading ? 'Cargando…' : notice;
  return (
    <>
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      <p role="status" className={status ? '' : 'visually-hidden'}>{status}</p>
    </>
  );
}

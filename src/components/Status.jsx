/** Loading skeleton that mirrors the final layout so the page doesn't jump. */
export function Skeleton() {
  return (
    <div className="skeleton" aria-busy="true">
      <div className="sk sk-title" aria-hidden="true" />
      <div className="sk sk-temp" aria-hidden="true" />
      <div className="sk sk-chart" aria-hidden="true" />
      <div className="sk sk-list" aria-hidden="true" />
    </div>
  );
}

/** Error panel: explains what happened, and offers the one action that can fix it. */
export function ErrorPanel({ error, onRetry }) {
  const hints = {
    network: 'Check your internet connection, then try again.',
    timeout: 'The service is slow right now. Try again in a moment.',
    http: 'The weather service had a problem. Try again shortly.',
    parse: 'The service sent something unexpected. Trying again usually helps.',
  };
  return (
    <div className="error-panel" role="alert">
      <h2>Couldn’t load the forecast</h2>
      <p>{error.message}</p>
      <p>{hints[error.kind] ?? 'Try again.'}</p>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

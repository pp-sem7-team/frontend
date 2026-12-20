import type { Change } from '../../types/api';

const statusText = {
  pending: 'Изменение принято. Анализ выполняется...',
  done: 'Анализ завершён.',
  failed: 'Анализ завершился ошибкой.',
};

function describe(item: unknown) {
  if (item && typeof item === 'object' && 'text' in item && typeof item.text === 'string') {
    return <>
      {item.text}
      {'file' in item && typeof item.file === 'string' &&
        <code className="block text-xs text-text-muted">{item.file}</code>}
    </>;
  }
  return typeof item === 'string' ? item : JSON.stringify(item, null, 2);
}

export function AnalysisStatus({ change }: { change: Change }) {
  const { status, structured_changes: result } = change.analysis;
  const empty = result == null || result === '' ||
    (typeof result === 'object' && Object.keys(result).length === 0);
  const items: unknown[] = Array.isArray(result) ? result : [result];
  return (
    <div className="mt-2 text-xs leading-5 text-text-secondary">
      <p role={status === 'failed' ? 'alert' : 'status'}
        className={status === 'failed' ? 'text-danger' : status === 'pending' ? 'text-warning' : 'text-success'}>
        {statusText[status]}
      </p>
      {status === 'done' && (empty ? <p>Нет данных анализа для отображения.</p> : (
        <ul aria-label="Результат анализа" className="mt-2 list-disc space-y-1 pl-4 wrap-anywhere marker:text-accent">
          {items.map((item, index) => <li key={index}>{describe(item)}</li>)}
        </ul>
      ))}
    </div>
  );
}

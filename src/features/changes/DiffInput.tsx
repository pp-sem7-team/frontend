import { CopyButton } from '../../components/ui/CopyButton';
import { useState } from 'react';
import { FileCode2, LoaderCircle, Upload } from 'lucide-react';

interface DiffInputProps {
  onAnalyze?: (rawDiff: string) => void | Promise<void | boolean>;
  isAnalyzing?: boolean;
  disabled?: boolean;
}

function previewLines(rawDiff: string) {
  let inHunk = false;
  return rawDiff.split('\n').map(line => {
    if (line.startsWith('diff --git ')) inHunk = false;
    if (line.startsWith('@@')) {
      inHunk = true;
      return { line, color: 'text-accent' };
    }
    if (!inHunk && /^(diff --git |index |--- |\+\+\+ )/.test(line)) {
      return { line, color: 'text-accent' };
    }
    if (line.startsWith('+')) {
      return { line, color: 'bg-green-500/10 text-green-700 dark:text-green-300' };
    }
    if (line.startsWith('-')) {
      return { line, color: 'bg-red-500/10 text-red-700 dark:text-red-300' };
    }
    return { line, color: '' };
  });
}

export function DiffInput({
  onAnalyze,
  isAnalyzing = false,
  disabled = false,
}: DiffInputProps) {
  const [rawDiff, setRawDiff] = useState('');
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');
  const locked = disabled || isAnalyzing || reading;
  const limit = Number(import.meta.env.VITE_RAW_DIFF_MAX_BYTES) || 12_000;
  const tooLarge = new TextEncoder().encode(rawDiff).length > limit;
  const preview = tooLarge ? [] : previewLines(rawDiff);

  const canAnalyze =
    rawDiff.trim().length > 0 &&
    !locked && !tooLarge &&
    Boolean(onAnalyze);

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canAnalyze || !onAnalyze) {
      return;
    }

    void onAnalyze(rawDiff);
  }

  async function loadFile(files: FileList | null) {
    if (locked || !files?.length) return;
    if (files.length !== 1) return setFileError('Выберите один файл.');
    const file = files[0];
    if (file.size > limit) return setFileError(`Максимальный размер файла — ${limit} байт.`);
    setReading(true);
    setFileError('');
    try {
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (!content.trim() || content.includes('\0')) return setFileError('Выберите непустой текстовый файл.');
      if (!rawDiff || window.confirm('Заменить введённый diff содержимым файла?')) setRawDiff(content);
    } catch {
      setFileError('Не удалось прочитать файл. Проверьте кодировку UTF-8.');
    } finally {
      setReading(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <FileCode2 size={18} />
        </div>

        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Анализ изменений
          </h3>

          <p className="mt-1 text-xs text-text-muted">
            Вставьте Git diff для анализа изменений.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          setDragging(!locked);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          setDragging(false);
          void loadFile(event.dataTransfer.files);
        }}>
        <label className={`mb-4 flex focus-within:border-accent cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-3 text-sm text-text-secondary ${dragging ? 'border-accent bg-accent-soft' : 'border-border'}`}>
          <Upload size={16} /> Выбрать Git diff или перетащить файл сюда
          <input type="file" accept=".diff,.patch,.txt,text/plain" className="sr-only" disabled={locked}
            onChange={event => {
              void loadFile(event.currentTarget.files);
              event.currentTarget.value = '';
            }} />
        </label>
        <label
          htmlFor="raw-diff"
          className="mb-2 block text-sm font-medium text-text-secondary"
        >
          Git diff
        </label>

        <textarea
          id="raw-diff"
          name="raw_diff"
          value={rawDiff}
          onChange={event => {
            setFileError('');
            setRawDiff(event.target.value);
          }}
          disabled={locked}
          placeholder="Вставьте сюда содержимое git diff..."
          spellCheck={false}
          className={[
            'min-h-[260px] w-full resize-y rounded-lg',
            'border border-border bg-background p-4',
            'font-mono text-[13px] leading-6 text-text-primary',
            'placeholder:text-text-muted',
            'outline-none transition-colors',
            'focus:border-accent',
            'disabled:cursor-not-allowed disabled:opacity-60',
          ].join(' ')}
        />

        {(fileError || tooLarge) && <p role="alert" className="text-sm text-danger">
          {fileError || `Размер diff превышает ${limit} байт.`}
        </p>}
        <div className="flex items-center justify-between rounded-lg bg-background px-2 text-xs">
          <code>git diff --staged</code>
          <CopyButton text="git diff --staged" label="Скопировать команду" />
        </div>
        {!tooLarge && rawDiff.trim() && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-text-secondary">
              Предпросмотр Git diff
            </summary>
            <pre className="mt-2 max-h-80 overflow-auto rounded-lg border border-border bg-background p-4 text-xs leading-6 text-text-primary">
              {preview.map(({ line, color }, index) => (
                <span key={index} className={`block min-w-max ${color}`}>
                  {line || '\u00a0'}
                </span>
              ))}
            </pre>
          </details>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-text-muted">
            Символов: {rawDiff.length}
          </span>

          <button
            type="submit"
            disabled={!canAnalyze}
            className={[
              'inline-flex w-full min-h-10 items-center justify-center gap-2',
              'rounded-lg bg-accent px-2 text-sm font-medium text-white',
              'transition-colors hover:bg-accent-hover',
              'disabled:cursor-not-allowed disabled:opacity-50',
            ].join(' ')}
          >
            {isAnalyzing && (
              <LoaderCircle
                size={16}
                className="animate-spin"
              />
            )}

            {isAnalyzing
              ? 'Отправляем...'
              : 'Анализировать изменения'}
          </button>
        </div>
      </form>
    </section>
  );
}

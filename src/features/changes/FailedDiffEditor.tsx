import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { RequestState } from '../../components/ui/RequestState';

const configuredLimit = Number(import.meta.env.VITE_RAW_DIFF_MAX_BYTES);
const maxDiffBytes = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 12_000;
const maxBodyBytes = 1_048_576;
const encoder = new TextEncoder();

export function FailedDiffEditor({ initialDiff, busy, saving, error, onSave, onCancel }: {
  initialDiff?: string;
  busy: boolean;
  saving: boolean;
  error: string | null;
  onSave: (rawDiff: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [rawDiff, setRawDiff] = useState(initialDiff ?? '');
  const tooLarge = encoder.encode(rawDiff).length > maxDiffBytes ||
    encoder.encode(JSON.stringify({ raw_diff: rawDiff })).length > maxBodyBytes;
  const valid = Boolean(rawDiff.trim()) && !tooLarge;

  return (
    <form className="mt-3 space-y-3 rounded-lg border border-border bg-surface p-4" onSubmit={event => {
      event.preventDefault();
      if (valid && !busy) void onSave(rawDiff);
    }}>
      {initialDiff === undefined && (
        <p className="text-sm text-text-secondary">Сохранённый diff недоступен. Вставьте исправленный diff целиком.</p>
      )}
      <label className="block text-sm">
        Исправленный Git diff
        <textarea
          required rows={8} spellCheck={false} aria-invalid={tooLarge}
          value={rawDiff} disabled={busy} onChange={event => setRawDiff(event.target.value)}
          className="mt-1 w-full resize-y rounded-lg border border-border bg-background p-2 font-mono text-sm"
        />
      </label>
      <RequestState error={tooLarge ? `Diff превышает лимит в ${maxDiffBytes} байт или лимит тела запроса в 1 МиБ.` : error} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" type="submit" disabled={!valid || busy} loading={saving}>Сохранить и запустить анализ</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}

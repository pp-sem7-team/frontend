import { useRef, useState } from 'react';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { resources } from '../../api/resources';
import { useMutation } from '../../hooks/useGeneration';
import type { Branch, Workspace } from '../../types/api';
import { Button } from './Button';
import { Input } from './Input';
import { RequestState } from './RequestState';

type Props = {
  resource: Workspace | Branch;
  onChanged: () => void;
};

export function ResourceActions({ resource, onChanged }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={`Действия с «${resource.name}»`} aria-haspopup="dialog"
        className="absolute right-2 top-3 rounded-lg p-2 text-text-secondary hover:bg-border hover:text-text-primary"
        onClick={() => setOpen(true)}>
        <Ellipsis size={18} />
      </button>
      {open && <ActionsDialog resource={resource} onChanged={onChanged} onClose={() => setOpen(false)} />}
    </>
  );
}

function ActionsDialog({ resource, onChanged, onClose }: Props & { onClose: () => void }) {
  const [action, setAction] = useState<'choose' | 'rename' | 'delete'>('choose');
  const [name, setName] = useState(resource.name);
  const dialog = useRef<HTMLDialogElement>(null);
  const branch = 'status' in resource ? resource : null;
  const mutation = useMutation('Не удалось изменить данные. Проверьте имя и повторите попытку.');
  const removing = action === 'delete';

  function finish() {
    dialog.current?.close();
    onChanged();
  }

  async function submit(signal: AbortSignal) {
    if (removing) {
      if (branch) await resources.deleteBranch(branch.id, signal);
      else await resources.deleteWorkspace(resource.id, signal);
    } else if (action === 'rename') {
      if (branch) await resources.updateBranch(branch.id, { name: name.trim() }, signal);
      else await resources.renameWorkspace(resource.id, name.trim(), signal);
    } else if (branch) {
      await resources.updateBranch(branch.id, { status: branch.status === 'active' ? 'closed' : 'active' }, signal);
    }
  }

  const invalid = action === 'rename' && (!name.trim() || name.trim() === resource.name);
  return (
    <dialog ref={node => {
      dialog.current = node;
      if (node && !node.open) node.showModal();
    }} aria-label={resource.name} onCancel={event => {
      if (mutation.busy) event.preventDefault();
    }} onClose={onClose}
      className="fixed inset-0 m-auto w-[min(400px,92vw)] rounded-xl border border-border bg-surface p-5 text-text-primary backdrop:bg-black/65">
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        if (!invalid && !mutation.busy) void mutation.run(submit, finish);
      }}>
        <h2 className="wrap-anywhere font-semibold">{branch ? 'Ветка' : 'Рабочая область'} «{resource.name}»</h2>
        {action === 'choose' && <div className="flex flex-col gap-2">
          <Button variant="secondary" disabled={mutation.busy} leftIcon={<Pencil size={15} />}
            onClick={() => setAction('rename')}>Переименовать</Button>
          {branch && <Button type="submit" variant="secondary" loading={mutation.busy}>
            {branch.status === 'active' ? 'Закрыть ветку' : 'Открыть ветку'}
          </Button>}
          <Button variant="ghost" className="text-danger" disabled={mutation.busy} leftIcon={<Trash2 size={15} />}
            onClick={() => setAction('delete')}>{branch ? 'Удалить ветку' : 'Удалить рабочую область'}</Button>
        </div>}
        {action === 'rename' && <Input label="Новое имя" id="rename-resource" autoFocus required
          value={name} onChange={event => setName(event.target.value)} disabled={mutation.busy} />}
        {removing && <p className="text-sm text-text-secondary">
          {branch ? 'Ветка и все её изменения, коммиты и PR будут удалены из GitMind.' :
            'Рабочая область и все её ветки, изменения, коммиты и PR будут удалены из GitMind.'} Отменить удаление нельзя.
        </p>}
        <RequestState error={mutation.error} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={mutation.busy} onClick={() => dialog.current?.close()}>Отмена</Button>
          {action !== 'choose' && <Button type="submit" variant={removing ? 'danger' : 'primary'}
            disabled={invalid} loading={mutation.busy}>{removing ? 'Удалить' : 'Сохранить'}</Button>}
        </div>
      </form>
    </dialog>
  );
}

import { useRef, useState, type ChangeEvent } from 'react';
import { Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../api/client';

type UploadPath = '/media/organisation-logo' | '/media/profile-photo';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function ImageUpload({
  endpoint,
  label,
  imageUrl,
  className = '',
  onUploaded,
  onRemoved,
}: {
  endpoint: UploadPath;
  label: string;
  imageUrl?: string | null;
  className?: string;
  onUploaded: (imageUrl: string) => void;
  onRemoved?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busyAction, setBusyAction] = useState<'upload' | 'remove' | null>(null);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Images must be 5 MB or smaller.');
      return;
    }

    setBusyAction('upload');
    try {
      const form = new FormData();
      form.append('file', file);
      const completed = await api<{ imageUrl: string | null; cleanupPending?: boolean }>(endpoint, {
        method: 'POST',
        body: form,
      });
      if (!completed.imageUrl) throw new Error('The image was uploaded, but its delivery URL could not be created.');
      onUploaded(completed.imageUrl);
      if (completed.cleanupPending) toast('Image updated; previous image cleanup is pending.');
      else toast.success('Image updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload this image.');
    } finally {
      setBusyAction(null);
    }
  }

  async function remove() {
    setBusyAction('remove');
    try {
      await api(endpoint, { method: 'DELETE' });
      onRemoved?.();
      toast.success('Image removed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove this image.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={event => void upload(event)}
      />
      <button
        type="button"
        disabled={busyAction !== null}
        onClick={() => inputRef.current?.click()}
        className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-900/[0.08] bg-white px-3 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-wait disabled:opacity-60 ${className}`}
      >
        <Camera size={14} />
        {busyAction === 'upload' ? 'Uploading…' : label}
      </button>
      {imageUrl && onRemoved && (
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => void remove()}
          className="ml-2 inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
        >
          {busyAction === 'remove' ? 'Removing…' : 'Remove'}
        </button>
      )}
    </>
  );
}

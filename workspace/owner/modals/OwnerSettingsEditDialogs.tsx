import { useState, type FormEvent, type ReactNode } from 'react';
import { Building2, MapPin, UserRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import type { Dashboard, User } from '../../../app/types';
import { Avatar, Field } from '../../shared/Components';
import { ImageUpload } from '../../shared/ImageUpload';
import { PremisesLocationDialog, type PremisesLocation } from '../../shared/dialogs/PremisesLocationDialog';

const fieldClass = 'field-shell h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400';

function EditDialog({
  title,
  titleId,
  icon,
  onClose,
  saving,
  children,
}: {
  title: string;
  titleId: string;
  icon: ReactNode;
  onClose: () => void;
  saving: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
              {icon}
            </span>
            <h2 id={titleId} className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">{title}</h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function DialogActions({ saving, onClose, saveLabel }: { saving: boolean; onClose: () => void; saveLabel: string }) {
  return (
    <div className="mt-1 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:flex-row sm:justify-end">
      <button type="button" disabled={saving} onClick={onClose} className="btn-ghost h-10 px-4 text-sm disabled:opacity-50">
        Cancel
      </button>
      <button type="submit" disabled={saving} className="btn-primary h-10 px-4 text-sm disabled:opacity-50">
        {saving ? 'Saving…' : saveLabel}
      </button>
    </div>
  );
}

export function ProfileSettingsDialog({
  user,
  profileImageUrl,
  onProfileImageChange,
  onProfileUpdated,
  onClose,
}: {
  user: User;
  profileImageUrl: string | null;
  onProfileImageChange: (url: string | null) => void;
  onProfileUpdated: (user: User) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(user.name ?? '');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await api<{ user: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim() }),
      });
      onProfileUpdated(result.user);
      toast.success('Profile updated.');
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditDialog title="Edit profile" titleId="profile-edit-title" icon={<UserRound size={18} />} onClose={onClose} saving={saving}>
      <form className="grid gap-4" onSubmit={event => void submit(event)}>
        <div className="flex items-center gap-3 rounded-xl border border-slate-900/[0.06] bg-white/80 p-3">
          <Avatar name={user.name ?? user.email} imageUrl={profileImageUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-slate-700">Profile photo</p>
            <p className="mt-0.5 text-[10px] text-slate-400">Publicly delivered · JPG, PNG, or WebP up to 5 MB</p>
            <ImageUpload
              endpoint="/media/profile-photo"
              label={profileImageUrl ? 'Change photo' : 'Upload photo'}
              imageUrl={profileImageUrl}
              onUploaded={onProfileImageChange}
              onRemoved={() => onProfileImageChange(null)}
              className="mt-2"
            />
          </div>
        </div>
        <Field label="Name" name="name" className={fieldClass} value={name} onChange={event => setName(event.target.value)} minLength={1} maxLength={160} required autoFocus />
        <div className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
          Email
          <p className="rounded-lg border border-slate-900/[0.06] bg-slate-50 px-3 py-2.5 text-sm font-normal tracking-normal text-slate-500">{user.email}</p>
          <span className="text-[10px] font-normal text-slate-400">Email is managed by your sign-in method.</span>
        </div>
        <DialogActions saving={saving} onClose={onClose} saveLabel="Save profile" />
      </form>
    </EditDialog>
  );
}

export function OrganisationSettingsDialog({
  name,
  logoUrl,
  onLogoChange,
  onSaved,
  onClose,
}: {
  name: string;
  logoUrl: string | null;
  onLogoChange: (url: string | null) => void;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [organisationName, setOrganisationName] = useState(name);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await api('/owner/settings/organisation', {
        method: 'PATCH',
        body: JSON.stringify({ name: organisationName.trim() }),
      });
      await onSaved();
      toast.success('Organisation updated.');
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the organisation.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditDialog title="Edit organisation" titleId="organisation-edit-title" icon={<Building2 size={18} />} onClose={onClose} saving={saving}>
      <form className="grid gap-4" onSubmit={event => void submit(event)}>
        <Field label="Organisation name" name="name" className={fieldClass} value={organisationName} onChange={event => setOrganisationName(event.target.value)} minLength={2} maxLength={180} required autoFocus />
        <div className="flex items-center gap-3 rounded-xl border border-slate-900/[0.06] bg-white/80 p-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-900/[0.07] bg-slate-50 text-indigo-600">
            {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-cover" /> : <Building2 size={21} />}
          </span>
          <div>
            <p className="text-[11px] font-semibold text-slate-700">Organisation logo</p>
            <p className="mt-0.5 text-[10px] text-slate-400">JPG, PNG, or WebP · up to 5 MB</p>
            <ImageUpload
              endpoint="/media/organisation-logo"
              label={logoUrl ? 'Change logo' : 'Upload logo'}
              imageUrl={logoUrl}
              onUploaded={onLogoChange}
              onRemoved={() => onLogoChange(null)}
              className="mt-2"
            />
          </div>
        </div>
        <DialogActions saving={saving} onClose={onClose} saveLabel="Save organisation" />
      </form>
    </EditDialog>
  );
}

export function PremisesSettingsDialog({
  premises,
  onSaved,
  onClose,
}: {
  premises: Dashboard['premises'];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(premises.name);
  const [address, setAddress] = useState(premises.address);
  const [timezone, setTimezone] = useState(premises.timezone);
  const [radius, setRadius] = useState(String(premises.allowedRadiusMeters));
  const [location, setLocation] = useState<Pick<PremisesLocation, 'latitude' | 'longitude'> | null>(null);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await api('/owner/settings/premises', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          timezone: timezone.trim(),
          allowedRadiusMeters: Number(radius),
          ...(location ?? {}),
        }),
      });
      await onSaved();
      toast.success('Premises updated.');
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the premises.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <EditDialog title="Edit premises" titleId="premises-edit-title" icon={<MapPin size={18} />} onClose={onClose} saving={saving}>
        <form className="grid gap-3" onSubmit={event => void submit(event)}>
          <Field label="Premises name" name="name" className={fieldClass} value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={160} required autoFocus />
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Address
            <textarea name="address" className="field-shell min-h-20 w-full resize-y rounded-lg px-3 py-2 text-sm text-slate-800 outline-none" value={address} onChange={event => setAddress(event.target.value)} minLength={3} maxLength={1000} required />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Time zone" name="timezone" className={fieldClass} value={timezone} onChange={event => setTimezone(event.target.value)} minLength={3} maxLength={64} required />
            <Field label="Attendance radius (metres)" name="radius" type="number" min={5} max={10000} step={1} className={fieldClass} value={radius} onChange={event => setRadius(event.target.value)} required />
          </div>
          <div className="rounded-xl border border-slate-900/[0.06] bg-white/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-slate-700">Workplace map location</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{location ? 'A new location is selected.' : 'Current location stays unchanged unless you select a new point.'}</p>
              </div>
              <button type="button" onClick={() => setLocationDialogOpen(true)} className="btn-ghost h-9 px-3 text-[10px]">
                <MapPin size={13} /> {location ? 'Change point' : 'Set point'}
              </button>
            </div>
          </div>
          <DialogActions saving={saving} onClose={onClose} saveLabel="Save premises" />
        </form>
      </EditDialog>
      {locationDialogOpen && (
        <PremisesLocationDialog
          address={address}
          existingLocation={{ latitude: premises.latitude, longitude: premises.longitude }}
          allowMapLink
          onClose={() => setLocationDialogOpen(false)}
          onCapture={captured => setLocation({ latitude: captured.latitude, longitude: captured.longitude })}
        />
      )}
    </>
  );
}

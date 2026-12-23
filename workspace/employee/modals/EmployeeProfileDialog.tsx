import { useState, type FormEvent } from 'react';
import { Camera, Loader2, Mail, MapPin, UserRound, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { EMPLOYEE_GENDER_OPTIONS, type EmployeeGender } from '../../../app/types';
import { Avatar } from '../../shared/Components';
import { ImageUpload } from '../../shared/ImageUpload';

type ProfileDialogMode = 'edit' | 'photo';

export function EmployeeProfileDialog({
  mode,
  organisationId,
  fullName,
  email,
  phone,
  address,
  gender,
  imageUrl,
  onImageUpdated,
  onClose,
}: {
  mode: ProfileDialogMode;
  organisationId: string;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  gender: EmployeeGender | null;
  imageUrl: string | null;
  onImageUpdated: (imageUrl: string | null) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [phoneValue, setPhoneValue] = useState(phone ?? '');
  const [addressValue, setAddressValue] = useState(address ?? '');
  const [genderValue, setGenderValue] = useState<EmployeeGender | ''>(gender ?? '');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await api('/employee/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          organisationId,
          phone: phoneValue.trim(),
          address: addressValue.trim(),
          gender: genderValue || null,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.employeeDashboard(organisationId) });
      toast.success('Profile updated.');
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  }

  function finishPhotoUpdate(url: string | null) {
    onImageUpdated(url);
    onClose();
  }

  const title = mode === 'edit' ? 'Edit profile' : 'Profile photo';

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="employee-profile-dialog-title" className="animate-rise w-full rounded-t-[20px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[18px]">
        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/70">
              {mode === 'edit' ? <UserRound size={18} /> : <Camera size={18} />}
            </span>
            <div className="min-w-0">
              <h2 id="employee-profile-dialog-title" className="font-display text-base font-bold text-slate-950">{title}</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">{mode === 'edit' ? 'Update your contact details.' : 'Upload or remove your profile picture.'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label={`Close ${title.toLowerCase()} dialog`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50">
            <X size={16} />
          </button>
        </header>

        {mode === 'edit' ? (
          <form onSubmit={event => void submit(event)} className="mt-5 grid gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-[10px] text-slate-600">
              <Mail size={13} className="shrink-0 text-teal-700" />
              <span className="min-w-0 truncate">{email}</span>
              <span className="ml-auto shrink-0 text-[9px] text-slate-400">Owner-managed</span>
            </div>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                maxLength={32}
                value={phoneValue}
                onChange={event => setPhoneValue(event.target.value)}
                className="field-shell h-10 rounded-lg px-3 text-xs text-slate-800 outline-none"
                placeholder="Add your phone number"
              />
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
              Gender <span className="font-normal text-slate-400">Optional</span>
              <select
                value={genderValue}
                onChange={event => {
                  const selected = event.currentTarget.value;
                  setGenderValue(EMPLOYEE_GENDER_OPTIONS.find(option => option.value === selected)?.value ?? '');
                }}
                className="field-shell h-10 rounded-lg px-3 text-xs text-slate-800 outline-none"
              >
                <option value="">Not specified</option>
                {EMPLOYEE_GENDER_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
              Home address
              <textarea
                autoComplete="street-address"
                maxLength={500}
                rows={3}
                value={addressValue}
                onChange={event => setAddressValue(event.target.value)}
                className="field-shell resize-none rounded-lg px-3 py-2 text-xs text-slate-800 outline-none"
                placeholder="Add your address"
              />
            </label>
            <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[9px] leading-4 text-slate-500">
              <MapPin size={12} className="mt-0.5 shrink-0 text-teal-700" />
              Your name, email, employee ID, and designation are managed by your organization owner. Gender is optional and can be changed here.
            </div>
            <div className="mt-1 flex justify-end gap-2">
              <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-9 px-3 text-[11px]">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary h-9 px-3 text-[11px]">
                {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : 'Save changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 grid justify-items-center gap-4">
            <div className="grid justify-items-center gap-2">
              <Avatar name={fullName} imageUrl={imageUrl} size="lg" className="!h-20 !w-20 !rounded-2xl !text-xl" />
              <span className="text-[11px] font-semibold text-slate-800">{fullName}</span>
            </div>
            <div className="flex items-center gap-2">
              <ImageUpload
                endpoint="/media/profile-photo"
                label={imageUrl ? 'Change photo' : 'Upload photo'}
                imageUrl={imageUrl}
                onUploaded={url => finishPhotoUpdate(url)}
                onRemoved={() => finishPhotoUpdate(null)}
              />
              <button type="button" onClick={onClose} className="btn-ghost h-9 px-3 text-[11px]">Done</button>
            </div>
            <p className="text-center text-[9px] leading-4 text-slate-400">JPG, PNG, or WebP · Up to 5 MB</p>
          </div>
        )}
      </section>
    </div>
  );
}

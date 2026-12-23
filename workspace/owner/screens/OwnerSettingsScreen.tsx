import { useState } from 'react';
import { Building2, Check, ChevronRight, Clock3, Copy, MapPin, MonitorSmartphone, Pencil, ShieldCheck, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Dashboard, User } from '../../../app/types';
import { Avatar, Badge, PageHeader, SectionHeader } from '../../shared/Components';
import { CurrentDeviceSummary, LoggedDevicesModal } from '../../shared/screens/LoggedDevicesScreen';
import {
  OrganisationSettingsDialog,
  PremisesSettingsDialog,
  ProfileSettingsDialog,
} from '../modals/OwnerSettingsEditDialogs';

type SettingsSection = 'profile' | 'organisation' | 'premises' | null;

export function OwnerSettingsScreen({
  view,
  data,
  user,
  logoUrl,
  profileImageUrl,
  onLogoChange,
  onProfileImageChange,
  onProfileUpdated,
  onWorkspaceUpdated,
}: {
  view: 'organisation' | 'profile';
  data: Dashboard;
  user: User;
  logoUrl: string | null;
  profileImageUrl: string | null;
  onLogoChange: (url: string | null) => void;
  onProfileImageChange: (url: string | null) => void;
  onProfileUpdated: (user: User) => void;
  onWorkspaceUpdated: () => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<SettingsSection>(null);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const isProfile = view === 'profile';

  async function copyId() {
    try {
      await navigator.clipboard.writeText(data.organisation.id);
      setCopied(true);
      toast.success('Organisation ID copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy the organisation ID.');
    }
  }

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow={isProfile ? 'Account' : 'Workspace'}
        title={isProfile ? 'Profile' : 'Organisation & premises'}
        actions={isProfile ? <Badge tone="brand" dot>Owner account</Badge> : <Badge tone="success" dot>Workspace active</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {!isProfile && (
          <section className="surface-solid overflow-hidden">
            <SectionHeader
              title="Organisation"
              icon={<Building2 size={17} />}
              actions={<EditButton label="Edit organisation" onClick={() => setEditing('organisation')} />}
            />
            <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <div>
                <dt className="eyebrow text-slate-400">Name</dt>
                <dd className="mt-2 text-sm font-semibold text-slate-900">{data.organisation.name}</dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Organisation ID</dt>
                <dd className="mt-2 flex items-center gap-2">
                  <code className="max-w-[190px] truncate rounded-lg bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-600">{data.organisation.id}</code>
                  <button
                    type="button"
                    onClick={() => void copyId()}
                    aria-label="Copy organisation ID"
                    className="grid h-7 w-7 place-items-center rounded-lg border border-slate-900/[0.07] bg-white text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Role</dt>
                <dd className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                    <ShieldCheck size={13} /> Owner
                  </span>
                  Full access to people, schedules and payroll.
                </dd>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-900/[0.07] bg-slate-50 text-indigo-600">
                  {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-cover" /> : <Building2 size={20} />}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-slate-500">Organisation logo</p>
                  <p className="mt-1 truncate text-[11px] text-slate-700">{logoUrl ? 'Logo uploaded' : 'No logo uploaded'}</p>
                </div>
              </div>
            </dl>
          </section>
        )}

        {isProfile && (
          <section className="surface-solid overflow-hidden">
            <SectionHeader
              title="Profile"
              icon={<UserRound size={17} />}
              actions={<EditButton label="Edit profile" onClick={() => setEditing('profile')} />}
            />
            <div className="flex items-center gap-3 p-4 sm:p-5">
              <Avatar name={user.name ?? user.email} imageUrl={profileImageUrl} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{user.name || 'Name not set'}</p>
                <p className="mt-1 truncate text-[11px] text-slate-500">{user.email}</p>
              </div>
            </div>
          </section>
        )}

        {isProfile && (
          <section className="surface-solid overflow-hidden">
            <SectionHeader
              title="Security"
              icon={<ShieldCheck size={17} />}
              actions={<Badge tone="success" dot>Protected</Badge>}
            />
            <div className="p-4 sm:p-5">
              <CurrentDeviceSummary />
              <p className="mt-3 text-[10.5px] leading-4 text-slate-500">
                Other browsers and phones that can still access your account can be reviewed and signed out.
              </p>
              <button
                type="button"
                onClick={() => setDevicesOpen(true)}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <MonitorSmartphone size={14} /> Manage logged devices <ChevronRight size={14} />
              </button>
            </div>
          </section>
        )}

        {!isProfile && (
          <section className="surface-solid overflow-hidden lg:col-span-2">
            <SectionHeader
              title="Premises"
              icon={<MapPin size={17} />}
              actions={<EditButton label="Edit premises" onClick={() => setEditing('premises')} />}
            />
            <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <div>
                <dt className="eyebrow text-slate-400">Name</dt>
                <dd className="mt-2 text-sm font-semibold text-slate-900">{data.premises.name}</dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Time zone</dt>
                <dd className="mt-2 flex items-center gap-1.5 text-sm text-slate-700">
                  <Clock3 size={14} className="text-indigo-500" /> {data.premises.timezone}
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Address</dt>
                <dd className="mt-2 text-sm text-slate-700">{data.premises.address}</dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Attendance radius</dt>
                <dd className="mt-2 text-sm text-slate-700">{data.premises.allowedRadiusMeters} metres</dd>
              </div>
              <div>
                <dt className="eyebrow text-slate-400">Coordinates</dt>
                <dd className="mt-2 font-mono text-[12px] text-slate-700">
                  {data.premises.latitude.toFixed(6)}, {data.premises.longitude.toFixed(6)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="eyebrow text-slate-400">Location policy</dt>
                <dd className="mt-2 text-[11px] leading-5 text-slate-500">
                  Arrival and departure capture a single foreground location fix. No background or periodic GPS tracking is used.
                </dd>
              </div>
            </dl>
          </section>
        )}
      </div>

      {editing === 'profile' && (
        <ProfileSettingsDialog
          user={user}
          profileImageUrl={profileImageUrl}
          onProfileImageChange={onProfileImageChange}
          onProfileUpdated={onProfileUpdated}
          onClose={() => setEditing(null)}
        />
      )}
      {editing === 'organisation' && (
        <OrganisationSettingsDialog
          name={data.organisation.name}
          logoUrl={logoUrl}
          onLogoChange={onLogoChange}
          onSaved={onWorkspaceUpdated}
          onClose={() => setEditing(null)}
        />
      )}
      {editing === 'premises' && (
        <PremisesSettingsDialog
          premises={data.premises}
          onSaved={onWorkspaceUpdated}
          onClose={() => setEditing(null)}
        />
      )}
      <LoggedDevicesModal open={devicesOpen} onClose={() => setDevicesOpen(false)} />
    </div>
  );
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="btn-ghost h-8 gap-1.5 px-2.5 text-[10px]">
      <Pencil size={12} />
      Edit
    </button>
  );
}

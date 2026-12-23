import { ArrowRight, BriefcaseBusiness, Building2, LogOut, ShieldCheck, Users } from 'lucide-react';
import type { Membership, User } from '../../../app/types';
import { Avatar, Brand } from '../../shared/Components';

export function RoleSelectionScreen({ user, memberships, onSelect, onLogout }: { user: User; memberships: Membership[]; onSelect: (membership: Membership) => void; onLogout: () => void }) {
  return (
    <main className="app-canvas grid min-h-screen place-items-center px-4 py-10">
      <section className="animate-rise w-full max-w-xl rounded-[18px] border border-white/80 bg-gradient-to-b from-white/95 to-white/88 p-6 shadow-[0_1px_2px_rgba(19,23,46,.04),0_30px_70px_-38px_rgba(36,40,96,.4)] backdrop-blur-xl sm:p-9">
        <div className="flex items-center justify-between">
          <Brand />
          <span className="hidden items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-[inset_0_1px_0_rgba(255,255,255,.6)] ring-1 ring-emerald-200/70 sm:flex">
            <ShieldCheck size={11} /> Verified
          </span>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Avatar name={user.name ?? user.email} imageUrl={user.avatarUrl} size="lg" />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.04em] text-slate-950">Where would you like to go?</h1>
          </div>
        </div>

        <div className="mt-7 space-y-2.5">
          {memberships.map(item => (
            <button
              key={`${item.organisationId}:${item.role}`}
              onClick={() => onSelect(item)}
              className="group flex w-full items-center gap-4 rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/50 p-4 text-left shadow-[0_1px_2px_rgba(19,23,46,.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_12px_24px_-20px_rgba(79,70,229,.4)]"
            >
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white shadow-md ring-1 ring-inset ring-white/15 ${
                  item.role === 'OWNER'
                    ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-indigo-500/25'
                    : 'bg-gradient-to-br from-sky-500 to-sky-700 shadow-sky-500/25'
                }`}
              >
                {item.logoUrl
                  ? <img src={item.logoUrl} alt="" className="h-full w-full rounded-xl object-cover" />
                  : item.role === 'OWNER' ? <Building2 size={20} /> : <Users size={20} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">{item.organisationName}</span>
                <span className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <BriefcaseBusiness size={12} />
                  {item.role === 'OWNER' ? 'Owner workspace' : 'Employee workspace'}
                </span>
              </span>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-900/[0.04] transition group-hover:bg-indigo-50 group-hover:text-indigo-600 group-hover:ring-indigo-100">
                <ArrowRight size={16} />
              </span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-center text-[10px] text-slate-400">Your workspace access is managed by your organisation.</p>
        <button onClick={onLogout} className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
          <LogOut size={12} /> Sign out
        </button>
      </section>
    </main>
  );
}

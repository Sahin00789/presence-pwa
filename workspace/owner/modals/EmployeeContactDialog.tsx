import { Mail, MessageCircle, Phone, X } from 'lucide-react';

export function EmployeeContactDialog({
  employeeName,
  value,
  type,
  onClose,
}: {
  employeeName: string;
  value: string;
  type: 'phone' | 'email';
  onClose: () => void;
}) {
  const phoneDigits = value.replace(/\D/g, '');
  const whatsappNumber = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-contact-title"
        className="animate-rise w-full rounded-t-[20px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-sm sm:rounded-[18px]"
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="employee-contact-title" className="font-display text-base font-bold text-slate-950">
              {type === 'phone' ? 'Contact employee' : 'Email employee'}
            </h2>
            <p className="mt-1 truncate text-xs text-slate-500">{employeeName} · {value}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={16} />
          </button>
        </header>

        <div className="mt-5 grid gap-2">
          {type === 'phone' ? (
            <>
              <a href={`tel:${value}`} className="btn-primary h-11 justify-center text-sm">
                <Phone size={15} /> Call
              </a>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost h-11 justify-center text-sm"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
            </>
          ) : (
            <a href={`mailto:${value}`} className="btn-primary h-11 justify-center text-sm">
              <Mail size={15} /> Compose email
            </a>
          )}
        </div>
      </section>
    </div>
  );
}

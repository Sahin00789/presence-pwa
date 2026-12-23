import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { promptPwaInstall, usePwaInstall, type PwaInstallSnapshot } from './pwaInstall';

type InstallTheme = 'owner' | 'employee';
type InstallSurface = 'dark' | 'light';

const accents = {
  owner: {
    darkIcon: 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-950/40 ring-1 ring-inset ring-white/15',
    lightIcon: 'bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60',
    lightHover: 'hover:border-indigo-200 hover:from-white hover:to-indigo-50/30',
    dialogIcon: 'from-indigo-500 to-indigo-700 shadow-indigo-500/25',
    stepBadge: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70',
    close: 'hover:bg-slate-100 hover:text-slate-700',
  },
  employee: {
    darkIcon: 'bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-md shadow-teal-950/40 ring-1 ring-inset ring-teal-100/20',
    lightIcon: 'bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-700 ring-1 ring-inset ring-teal-200/60',
    lightHover: 'hover:border-teal-200 hover:from-white hover:to-teal-50/30',
    dialogIcon: 'from-teal-500 to-teal-700 shadow-teal-500/25',
    stepBadge: 'bg-teal-50 text-teal-700 ring-teal-200/70',
    close: 'hover:bg-slate-100 hover:text-slate-700',
  },
} as const;

function buildGuide(install: PwaInstallSnapshot) {
  if (install.isIos) {
    return {
      title: install.isSafari ? 'Add Presence to your Home Screen' : 'Open this page in Safari',
      intro: install.isSafari
        ? 'Safari installs web apps from the Share menu.'
        : 'iPhone and iPad only support Home Screen installation from Safari.',
      steps: install.isSafari
        ? [
            'Tap the Share button in the Safari toolbar.',
            'Scroll down and tap “Add to Home Screen”.',
            'Tap “Add” to finish.',
          ]
        : [
            'Open Presence in Safari on this device.',
            'Tap the Share button in the toolbar.',
            'Choose “Add to Home Screen”, then tap “Add”.',
          ],
    };
  }

  if (install.isAndroid) {
    return {
      title: 'Install Presence on Android',
      intro: 'Use your browser menu to add Presence to your home screen.',
      steps: [
        'Open the browser menu (⋮).',
        'Tap “Install app” or “Add to Home screen”.',
        'Confirm to add Presence to your home screen.',
      ],
    };
  }

  if (install.isFirefox) {
    return {
      title: 'Use a Chromium browser to install',
      intro: 'Firefox does not install web apps on desktop. Open Presence in Chrome or Edge to install it.',
      steps: [
        'Open Presence in Chrome or Edge.',
        'Click the install icon in the address bar.',
        'Confirm to install the app.',
      ],
    };
  }

  if (install.isSafari) {
    return {
      title: 'Add Presence to your Dock',
      intro: 'Safari on Mac can install Presence as a standalone web app.',
      steps: [
        'Open the File menu in Safari.',
        'Choose “Add to Dock”.',
        'Confirm to add Presence to your Dock.',
      ],
    };
  }

  return {
    title: 'Install Presence on this computer',
    intro: 'Chrome and Edge can install Presence from the address bar.',
    steps: [
      'Click the install icon in the address bar, or open the browser menu.',
      'Choose “Install Presence” or “Apps → Install this site as an app”.',
      'Confirm to open Presence in its own window.',
    ],
  };
}

export function PwaInstallButton({
  theme = 'owner',
  surface = 'dark',
  className = '',
}: {
  theme?: InstallTheme;
  surface?: InstallSurface;
  className?: string;
}) {
  const install = usePwaInstall();
  const [busy, setBusy] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const accent = accents[theme];

  useEffect(() => {
    if (install.installed) setHelpOpen(false);
  }, [install.installed]);

  if (install.installed) return null;

  const title = install.isIos ? 'Add to Home Screen' : 'Install app';
  const subtitle = install.isIos ? 'Get quick access from your Home Screen' : 'Open Presence like a native app';

  async function handleClick() {
    if (busy) return;
    if (!install.canPrompt) {
      setHelpOpen(true);
      return;
    }
    setBusy(true);
    try {
      const outcome = await promptPwaInstall();
      if (outcome === 'accepted') toast.success('Presence is installing…');
      else if (outcome === 'dismissed') toast('Install cancelled. You can try again from this menu.');
      else setHelpOpen(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={busy}
        aria-label={title}
        className={`group flex w-full items-center gap-2.5 rounded-xl text-left transition disabled:cursor-wait disabled:opacity-70 ${
          surface === 'dark'
            ? 'border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.025] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.05)] hover:border-white/20 hover:from-white/[0.1] hover:to-white/[0.04]'
            : `border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/60 p-3 shadow-[0_1px_2px_rgba(19,23,46,.04)] ${accent.lightHover}`
        } ${className}`}
      >
        <span className={`grid shrink-0 place-items-center rounded-lg ${surface === 'dark' ? 'h-9 w-9' : 'h-10 w-10'} ${surface === 'dark' ? accent.darkIcon : accent.lightIcon}`}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} strokeWidth={2.1} />}
        </span>
        <span className="min-w-0 flex-1">
          <strong className={`block truncate font-semibold ${surface === 'dark' ? 'text-[11px] text-white' : 'text-[13px] text-slate-900'}`}>{title}</strong>
          <span className={`block truncate ${surface === 'dark' ? 'text-[10px] text-white/45' : 'text-[10px] text-slate-500'}`}>{subtitle}</span>
        </span>
      </button>

      {createPortal(
        <AnimatePresence>
          {helpOpen && (
            <InstallHelpDialog
              install={install}
              theme={theme}
              onClose={() => setHelpOpen(false)}
            />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function InstallHelpDialog({
  install,
  theme,
  onClose,
}: {
  install: PwaInstallSnapshot;
  theme: InstallTheme;
  onClose: () => void;
}) {
  const accent = accents[theme];
  const guide = buildGuide(install);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-end bg-slate-950/55 p-0 backdrop-blur-sm sm:place-items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:rounded-[18px]"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-900/[0.06] bg-gradient-to-r from-slate-50/80 to-transparent px-6 py-5">
          <div className="flex items-center gap-3">
            <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ring-1 ring-inset ring-white/15 ${accent.dialogIcon}`}>
              <Download size={20} />
            </span>
            <div>
              <h2 id="pwa-install-title" className="font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">
                {guide.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close install instructions"
            onClick={onClose}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition ${accent.close}`}
          >
            <X size={17} />
          </button>
        </header>

        <div className="p-4">
          <p className="px-1 text-[11px] leading-5 text-slate-500">{guide.intro}</p>

          <ol className="mt-3 space-y-2.5">
            {guide.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/70 px-3.5 py-3">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ring-1 ring-inset ${accent.stepBadge}`}>
                  {index + 1}
                </span>
                <span className="text-[11px] leading-5 text-slate-600">{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
            <p className="text-[10px] leading-4 text-slate-500">
              Installing gives you a full-screen window, a home screen or desktop shortcut, and faster access. You can uninstall it any time from your device settings.
            </p>
          </div>

          <button type="button" onClick={onClose} className="btn-ghost mt-4 h-11 w-full text-sm">
            Got it
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}

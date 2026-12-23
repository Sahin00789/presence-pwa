import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, Mail, RefreshCw } from 'lucide-react';
import { APP_NAME, supportMailto } from './appInfo';
import { Brand } from '../workspace/shared/Components';

type State = { hasError: boolean };

/** Keeps a render failure from turning the whole PWA into a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Presence failed to render', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="app-canvas grid min-h-screen place-items-center px-4 py-10">
        <section className="animate-rise w-full max-w-md rounded-[18px] border border-white/80 bg-gradient-to-b from-white/95 to-white/88 p-8 text-center shadow-[0_1px_2px_rgba(19,23,46,.04),0_30px_70px_-38px_rgba(36,40,96,.4)] backdrop-blur-xl sm:p-9">
          <div className="flex justify-center"><Brand /></div>
          <span className="mx-auto mt-7 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/70 text-amber-600 ring-1 ring-inset ring-amber-200/70">
            <AlertTriangle size={20} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.04em] text-slate-950">Something went wrong</h1>
          <p className="mt-2 text-[12.5px] leading-6 text-slate-500">
            {APP_NAME} hit an unexpected screen error. Your session and saved data are safe. Reload to continue.
          </p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => window.location.reload()} className="btn-primary h-10 px-4 text-[11px]">
              <RefreshCw size={14} /> Reload app
            </button>
            <a href="/auth" className="btn-ghost h-10 px-4 text-[11px]">
              <Home size={14} /> Go to sign in
            </a>
          </div>
          <a href={supportMailto('Presence app error')} className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-indigo-600 transition hover:text-indigo-800">
            <Mail size={12} /> Report this problem
          </a>
        </section>
      </main>
    );
  }
}

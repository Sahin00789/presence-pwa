import { useEffect, useRef } from 'react';

type GoogleWindow = Window & {
  google?: {
    accounts: {
      id: {
        initialize(options: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup' }): void;
        renderButton(element: HTMLElement, options: Record<string, string>): void;
      };
    };
  };
};

export function GoogleSignInButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;

  useEffect(() => {
    let attempts = 0;
    let observer: ResizeObserver | null = null;
    const timer = window.setInterval(() => {
      const google = (window as GoogleWindow).google?.accounts.id;
      const element = ref.current;
      if (!google || !element) {
        if (++attempts > 50) window.clearInterval(timer);
        return;
      }
      window.clearInterval(timer);
      google.initialize({ client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID!, ux_mode: 'popup', callback: response => callback.current(response.credential) });

      let lastWidth = 0;
      const render = () => {
        const host = ref.current;
        if (!host) return;
        const width = Math.max(220, Math.min(360, Math.round(host.clientWidth || 360)));
        if (Math.abs(width - lastWidth) < 2) return;
        lastWidth = width;
        host.replaceChildren();
        google.renderButton(host, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          width: String(width),
          logo_alignment: 'left',
        });
      };
      render();
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(render);
        observer.observe(element);
      }
    }, 100);

    return () => {
      window.clearInterval(timer);
      observer?.disconnect();
    };
  }, []);

  return <div className="flex min-h-11 w-full justify-center" ref={ref} />;
}

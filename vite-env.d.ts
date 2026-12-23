/// <reference types="vite/client" />
interface ImportMetaEnv { readonly VITE_API_URL?: string; readonly VITE_GOOGLE_CLIENT_ID?: string; readonly VITE_SUPPORT_EMAIL?: string }
interface ImportMeta { readonly env: ImportMetaEnv }
declare const __APP_VERSION__: string;
interface Window {
  google?: { accounts: { id: { initialize(options: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup' }): void; renderButton(element: HTMLElement, options: Record<string, string>): void } } };
}

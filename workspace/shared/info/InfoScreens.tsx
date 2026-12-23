import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { APP_VERSION, LEGAL_EFFECTIVE_DATE } from '../../../app/appInfo';
import { Badge, PageHeader } from '../Components';
import { PwaInstallButton } from '../pwa/PwaInstallButton';
import {
  AboutContent,
  HelpContent,
  PrivacyContent,
  TermsContent,
  type InfoNavigate,
} from './InfoContent';

function InfoShell({
  eyebrow,
  title,
  description,
  actions,
  embedded = false,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  embedded?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={embedded ? 'w-full py-1' : 'w-full px-4 py-4 md:px-8'}>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />
      {children}
    </div>
  );
}

export function AboutScreen({ onNavigate, embedded, theme = 'owner' }: { onNavigate?: InfoNavigate; embedded?: boolean; theme?: 'owner' | 'employee' }) {
  return (
    <InfoShell
      eyebrow="Presence · About"
      title="About Presence"
      description="The product, the principles behind it, and the details of this build."
      embedded={embedded}
    >
      <AboutContent
        onNavigate={onNavigate}
        installSlot={<PwaInstallButton theme={theme} surface="light" />}
      />
    </InfoShell>
  );
}

export function HelpSupportScreen({ embedded }: { embedded?: boolean }) {
  return (
    <InfoShell
      eyebrow="Presence · Support"
      title="Help & support"
      description="Answers, account guidance, and a direct route to our team."
      embedded={embedded}
    >
      <HelpContent />
    </InfoShell>
  );
}

function LegalScreen({
  eyebrow,
  title,
  description,
  onNavigate,
  embedded = false,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onNavigate?: InfoNavigate;
  embedded?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={embedded ? 'w-full py-1' : 'w-full px-4 py-4 md:px-8'}>
      {onNavigate && (
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition hover:text-indigo-700"
        >
          <ArrowLeft size={14} /> Back to About
        </button>
      )}
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={<Badge tone="neutral">Effective {LEGAL_EFFECTIVE_DATE}</Badge>}
      />
      {children}
    </div>
  );
}

export function PrivacyPolicyScreen({ onNavigate, embedded }: { onNavigate?: InfoNavigate; embedded?: boolean }) {
  return (
    <LegalScreen
      eyebrow="Presence · Privacy"
      title="Privacy Policy"
      description="What Presence collects, why it is needed, and the choices available to you."
      onNavigate={onNavigate}
      embedded={embedded}
    >
      <PrivacyContent />
    </LegalScreen>
  );
}

export function TermsOfServiceScreen({ onNavigate, embedded }: { onNavigate?: InfoNavigate; embedded?: boolean }) {
  return (
    <LegalScreen
      eyebrow="Presence · Terms"
      title="Terms of Service"
      description="The rules that apply when an organisation or employee uses Presence."
      onNavigate={onNavigate}
      embedded={embedded}
    >
      <TermsContent />
    </LegalScreen>
  );
}


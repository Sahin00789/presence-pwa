import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type SecondaryScreenHeaderContextValue = {
  actionsTarget: HTMLElement | null;
};

export const SecondaryScreenHeaderContext = createContext<SecondaryScreenHeaderContextValue | null>(null);

export function useSecondaryScreenHeader() {
  return useContext(SecondaryScreenHeaderContext);
}

/** Renders header actions into the mobile secondary screen header without duplicating a title. */
export function SecondaryScreenHeaderActions({ children }: { children: ReactNode }) {
  const target = useSecondaryScreenHeader()?.actionsTarget ?? null;
  return target ? createPortal(children, target) : null;
}

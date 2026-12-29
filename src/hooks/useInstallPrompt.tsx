import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallState = BeforeInstallPromptEvent | 'installed' | null;
let state: InstallState = null;
const listeners = new Set<() => void>();

function setState(next: InstallState) {
  state = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The prompt is a one-shot event. Capture it before routing or onboarding
// can defer the home page, and keep it available across route changes.
export function captureInstallPrompt() {
  if (window.matchMedia('(display-mode: standalone)').matches) {
    setState('installed');
    return;
  }

  const available = (event: Event) => {
    event.preventDefault();
    setState(event as BeforeInstallPromptEvent);
  };
  const installed = () => setState('installed');
  window.addEventListener('beforeinstallprompt', available);
  window.addEventListener('appinstalled', installed);
  import.meta.hot?.dispose(() => {
    window.removeEventListener('beforeinstallprompt', available);
    window.removeEventListener('appinstalled', installed);
  });
}

async function install() {
  const prompt = state;
  if (!prompt || prompt === 'installed') return false;
  setState(null);
  try {
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') setState('installed');
    return outcome === 'accepted';
  } catch {
    // An expired prompt cannot be reused. Wait for a fresh browser event.
    return false;
  }
}

export function useInstallPrompt() {
  const current = useSyncExternalStore(subscribe, () => state);
  return { canInstall: !!current && current !== 'installed', isInstalled: current === 'installed', install };
}

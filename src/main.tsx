import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './index.css';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error(error);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-lg p-6">
          <h1 className="text-2xl font-semibold">Da ist etwas schiefgelaufen</h1>
          <p className="mt-2 text-ink-soft">Deine Daten sind sicher auf dem Gerät gespeichert. Bitte lade die App neu.</p>
          <pre className="mt-4 overflow-auto rounded-xl bg-beige-100 p-3 text-xs">{this.state.error.message}</pre>
          <button className="mt-4 min-h-12 rounded-2xl bg-sage-600 px-5 font-semibold text-white" onClick={() => location.reload()}>
            Neu laden
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Service Worker: Offline-Nutzung und automatische Aktualisierung
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

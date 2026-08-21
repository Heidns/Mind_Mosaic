import { Component } from 'react';

/**
 * Top-level error boundary.
 *
 * Without one, any render-time exception blanks the page with no explanation. React has no hook
 * equivalent for this, so it stays a class component.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[Mind Mosaic] Unhandled render error:', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-6 text-center text-white">
        <h1 className="mb-3 text-2xl font-bold text-indigo-400">Something went wrong</h1>
        <p className="mb-6 max-w-md text-sm text-slate-300">
          Mind Mosaic hit an unexpected error. Your saved sessions are safe — reloading usually
          clears it.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-indigo-700"
        >
          Reload
        </button>
        {import.meta.env.DEV && (
          <pre className="mt-6 max-w-xl overflow-auto rounded-lg bg-slate-800 p-4 text-left text-xs text-red-300">
            {String(error?.stack || error)}
          </pre>
        )}
      </div>
    );
  }
}

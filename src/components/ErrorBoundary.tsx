import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Intentionally avoid logging raw stack traces or user state to browser console in production
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen app-ambient-bg flex items-center justify-center p-6">
          <div className="w-full max-w-[390px] bg-white rounded-[24px] p-6 shadow-[0_12px_32px_rgba(17,17,17,0.08)] border border-black/[0.06] text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-[#111111]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5F5E62] leading-relaxed">
              We ran into an unexpected error while loading your nutrition workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Reload HealthNutri AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

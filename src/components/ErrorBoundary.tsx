import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'An unexpected issue interrupted this view. Your saved draft is safe on this device.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error?.includes('Quota exceeded')) {
        friendly = 'Daily free database quota reached. It resets automatically at midnight Pacific Time.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full bg-white border border-zinc-200 p-8 sm:p-10">
            <img
              src="/assets/legally-lit-logo-transparent.png"
              alt="Legally Lit"
              className="h-12 w-auto mb-8"
              referrerPolicy="no-referrer"
            />
            <h1 className="font-serif text-3xl font-semibold text-[#0A0A0C] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed mb-8">
              {this.state.message}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-5 py-2.5 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors cursor-pointer ll-focus"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 text-sm font-medium border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

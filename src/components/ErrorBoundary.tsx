import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FCF6F3] px-4 py-12">
          <div className="max-w-md w-full bg-white border border-[#EEDEE2] rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center gap-2.5 text-[#7A2E44]">
              <AlertCircle className="w-5 h-5 text-[#9E3F5A] shrink-0" aria-hidden="true" />
              <h1 className="font-display text-lg font-semibold text-[#2C1B26]">
                Unable to load workspace view
              </h1>
            </div>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Something interrupted this operation. You can reload the application or return to
              the home page.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-5 py-2 text-xs font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] hover:bg-[#F3E5E9] rounded-full transition-colors"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

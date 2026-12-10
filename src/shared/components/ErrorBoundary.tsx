import { Component } from "react";

import type {
  ErrorInfo,
  ReactNode,
} from "react";

import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<
  Props,
  State
> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
    };
  }

  componentDidCatch(
    error: Error,
    info: ErrorInfo,
  ) {
    if (import.meta.env.DEV) {
      console.error(
        "MDMS rendering error:",
        error,
        info.componentStack,
      );
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-page">
          <section
            className="error-boundary-card"
            role="alert"
          >
            <AlertTriangle size={40} />

            <h1>Something went wrong</h1>

            <p>
              MDMS encountered an unexpected
              error. Please reload the page
              to continue.
            </p>

            <button
              type="button"
              className="error-retry-button"
              onClick={() =>
                window.location.reload()
              }
            >
              Reload page
            </button>

            <a href="/login">
              Return to login
            </a>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

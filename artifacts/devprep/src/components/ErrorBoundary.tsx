import { Component, type ReactNode, type ErrorInfo } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  title?: string;
  description?: string;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

const ERROR_MESSAGES = {
  generic: "Something went wrong",
  network: "Unable to connect. Please check your internet connection.",
  timeout: "The request took too long. Please try again.",
  render: "We encountered an issue displaying this content.",
};

function getUserFriendlyMessage(error: Error | null): string {
  if (!error) return ERROR_MESSAGES.generic;

  const message = error.message?.toLowerCase() || "";

  if (message.includes("network") || message.includes("fetch")) {
    return ERROR_MESSAGES.network;
  }
  if (message.includes("timeout")) {
    return ERROR_MESSAGES.timeout;
  }
  if (message.includes("render") || message.includes("component")) {
    return ERROR_MESSAGES.render;
  }

  return ERROR_MESSAGES.generic;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const userMessage = getUserFriendlyMessage(this.state.error);

      return (
        <div
          className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center"
          role="alert"
          aria-live="assertive"
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mb-6 transition-transform hover:scale-105"
            style={{
              background: "hsl(var(--destructive) / 0.12)",
              border: "2px solid hsl(var(--destructive) / 0.25)",
            }}
          >
            <AlertTriangle
              size={32}
              style={{ color: "hsl(var(--destructive))" }}
              aria-hidden="true"
            />
          </div>

          <h2 className="text-xl font-bold text-foreground mb-2">
            {this.props.title || ERROR_MESSAGES.render}
          </h2>

          <p className="text-sm text-muted-foreground mb-2 max-w-md">
            {userMessage}
          </p>

          {this.props.showDetails && this.state.error && (
            <details className="mt-4 p-3 rounded-lg bg-muted/50 text-left w-full max-w-md">
              <summary className="text-xs font-semibold text-muted-foreground cursor-pointer">
                Technical Details
              </summary>
              <pre className="mt-2 text-xs text-destructive overflow-auto max-h-32 whitespace-pre-wrap">
                {this.state.error.name}: {this.state.error.message}
              </pre>
            </details>
          )}

          <div className="flex items-center gap-3 mt-6">
            <Button
              onClick={this.handleReset}
              variant="default"
              className="btn-micro"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Try Again
            </Button>

            <Button
              onClick={this.handleGoHome}
              variant="outline"
              className="btn-micro"
            >
              <Home size={14} aria-hidden="true" />
              Go Home
            </Button>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            If this problem persists, please refresh the page or contact
            support.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

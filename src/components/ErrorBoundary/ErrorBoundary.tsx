import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught runtime error caught by ErrorBoundary:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px", textAlign: "center", fontFamily: "sans-serif" }}>
          <h2> Something went wrong, but CampusStay is recovery ready!</h2>
          <p style={{ color: "#666", margin: "10px 0 20px" }}>
            The application intercepted a transient runtime glitch. Please refresh to continue smooth operation.
          </p>
          {this.state.error && (
            <p style={{ color: "#d63031", fontSize: "12px", background: "rgba(214, 48, 49, 0.1)", padding: "10px", borderRadius: "6px", maxWidth: "600px", margin: "0 auto 20px", wordBreak: "break-word" }}>
              <code>{this.state.error.toString()}</code>
            </p>
          )}
          <div style={{ display: "flex", justifyContent: "center", gap: "10px" }}>
            <button
              onClick={() => this.setState({ hasError: false, error: undefined })}
              style={{
                padding: "10px 20px",
                background: "#00b894",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              ⚡ Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: "10px 20px",
                background: "#6C5CE7",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              🔄 Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

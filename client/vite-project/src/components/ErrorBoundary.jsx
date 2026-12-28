import { Component } from "react";

// Shows a friendly screen instead of a blank page if something in the app crashes
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("App crashed:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen bg-[#f3f3f3] flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 max-w-md text-center">
          <h1 className="text-xl font-semibold text-gray-800">Something went wrong</h1>
          <p className="text-gray-500 mt-2 text-sm">The page hit an unexpected problem. Reloading usually fixes it.</p>
          <button
            onClick={() => window.location.assign("/")}
            className="mt-6 bg-black text-white px-8 py-3 rounded-full hover:opacity-90 cursor-pointer"
          >
            Reload the app
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;

import { Component } from 'react';
import type { ReactNode } from 'react';
export default class ErrorBoundary extends Component<{ children: ReactNode; name: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <section className="panel empty" role="alert">
      <h2>{this.props.name} unavailable</h2><p>This panel encountered an error.</p>
      <button className="secondary" onClick={() => this.setState({ failed: false })}>Retry panel</button>
    </section>;
    return this.props.children;
  }
}

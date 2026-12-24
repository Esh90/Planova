import { Component, type ReactNode } from "react";

interface Props { fallback: ReactNode; children: ReactNode }

/** Shows `fallback` if a loaded asset fails, so a missing file never takes the 3D view down. */
export class Fallback extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("A 3D asset could not load; showing the built-in version.", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

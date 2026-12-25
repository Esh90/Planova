let supported: boolean | null = null;

/** Checked once: every new WebGL context uses graphics memory. */
export function hasWebGl(): boolean {
  if (supported === null) {
    const context = document.createElement("canvas").getContext("webgl2");
    supported = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supported;
}

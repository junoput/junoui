export interface ViewportOptions {
  /**
   * Reveal clipped fields on focus, a keyboard height change or recovery.
   * Wrap the field and message in [data-juno-reveal] to include both when they fit.
   * Use data-juno-reveal="document" only for normal-flow forms on a scrolling page.
   * Dispatch a bubbling 'juno-reveal' on the focused field after inline validation.
   */
  revealFocus?: boolean;
  /** Optional CSS hook on the bound root, e.g. 'data-juno-keyboard'. */
  keyboardAttribute?: `data-${string}`;
}

/**
 * Set --juno-viewport-height and --juno-viewport-offset on a shared root.
 * Defaults to document.documentElement, including sibling portal hosts.
 * Call the returned function on unmount. Safe when the DOM is unavailable.
 */
export declare function bindViewport(
  root?: HTMLElement | null,
  options?: ViewportOptions,
): () => void;

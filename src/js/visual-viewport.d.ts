export interface ViewportOptions {
  /** Reveal clipped fields on focus, a keyboard height change or recovery from invalid bounds. */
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

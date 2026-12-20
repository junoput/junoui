/** Physical navigation side. A null value means keep both normal safe areas. */
export type RailEdge = 'left' | 'right' | null;

/** For installed, portrait-native phones with the camera at the portrait top. */
export declare function resolveRailEdge(view?: Window | null): RailEdge;

/**
 * Call listener immediately, then whenever the resolved edge changes.
 * Defaults to the current window. Pass an iframe's window to observe it.
 * Call the returned function on unmount. Safe without a DOM.
 */
export declare function subscribeRailEdge(
  listener: (edge: RailEdge) => void,
  view?: Window | null,
): () => void;

/** A tab reading may be stale. Keep full physical insets in a tab. */
export type RailPlacement =
  | { readonly edge: 'left' | 'right'; readonly source: 'installed' | 'tab' }
  | { readonly edge: null; readonly source: null };

/** Includes tab hints for placement only. Returns both the side and its source. */
export declare function resolveRailPlacement(view?: Window | null): RailPlacement;

/** Report on mount and on changes to either the side or its source. */
export declare function subscribeRailPlacement(
  listener: (placement: RailPlacement) => void,
  view?: Window | null,
): () => void;

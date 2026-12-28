export const PANE_WIDTH = 360

/** Whether the pane goes beside the map's middle instead of at the bottom. */
export const isWide = (width: number) => width >= 768

/**
 * The heights that a sheet rests at, as shares of the `room` between the screen's safe areas:
 * just the search bar, the middle, and all of it.
 */
export const detents = (room: number) => [80 / room, 0.45, 1]
export const FIRST_DETENT = 1

/**
 * For what is pressed while typing. On web the field would lose focus first, and what is
 * pressed may be gone before it is clicked.
 */
export const keepsFocus = { onMouseDown: (e: { preventDefault(): void }) => e.preventDefault() }

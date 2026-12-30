/** "1 room", "2 rooms". */
export const count = (things: readonly unknown[], one: string) =>
  `${things.length} ${one}${things.length === 1 ? '' : 's'}`

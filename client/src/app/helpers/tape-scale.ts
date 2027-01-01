export interface TapeScale {
  /** Number of characters at the end of the scale. */
  max: number;
  /** Characters between two long ticks, and between two short ones. */
  major: number;
  minor: number;
}

/** Scale that fits `length`. It changes in steps, so that the tape grows while typing instead of staying full. */
export function tapeScale(length: number): TapeScale {
  if (length <= 50) return { max: 50, major: 10, minor: 1 };
  if (length <= 100) return { max: 100, major: 10, minor: 2 };
  if (length <= 200) return { max: 200, major: 20, minor: 5 };
  if (length <= 500) return { max: 500, major: 50, minor: 10 };
  const max = Math.ceil(length / 1000) * 1000;
  return { max, major: max / 10, minor: max / 50 };
}

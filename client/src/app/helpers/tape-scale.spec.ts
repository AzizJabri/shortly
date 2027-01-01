import { tapeScale } from './tape-scale';

describe('tapeScale', () => {
  it('always fits the length, with whole ticks', () => {
    for (const length of [0, 19, 50, 51, 200, 207, 500, 501, 1000, 2048, 9999]) {
      const { max, major, minor } = tapeScale(length);
      expect(max).toBeGreaterThanOrEqual(length);
      expect(max % major).toBe(0);
      expect(major % minor).toBe(0);
    }
  });
});

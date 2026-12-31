export interface Change {
  type: 'increase' | 'decrease' | 'no change';
  /** Always >= 0, the direction is in `type`. */
  percentage: number;
}

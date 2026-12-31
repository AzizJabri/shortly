import { Change } from '../change';
import { Link } from '../link';

export interface StatsResponse {
  type: string;
  totalClicks: number;
  clicksLast30Days: number;
  clicksLast7Days: number;
  clicksLast24Hours: number;
  monthIntervalName: string;
  /** Premium only. */
  changes?: {
    last30Days: Change;
    last7Days: Change;
    last24Hours: Change;
  };
}

export interface TodayResponse {
  type: string;
  /** Number of links created in the last 24 hours. */
  links: number;
  /** null means unlimited. */
  limit: number | null;
}

export type StatsRange = 7 | 30 | 90;

export interface ClicksPoint {
  /** UTC day, YYYY-MM-DD. */
  date: string;
  clicks: number;
}

export interface ClicksResponse {
  type: string;
  days: number;
  series: ClicksPoint[];
}

export interface BreakdownItem {
  name: string;
  clicks: number;
}

export interface LinkStatsResponse extends ClicksResponse {
  link: Link;
  totalClicks: number;
  referers: BreakdownItem[];
  platforms: BreakdownItem[];
  browsers: BreakdownItem[];
}

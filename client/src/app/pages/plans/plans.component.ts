import { AsyncPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { StatsService } from '../../services/stats.service';

/** The plan of the user first and in full, then what is different in the other one. */
@Component({
  selector: 'app-plans',
  imports: [AsyncPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './plans.component.html',
  styleUrl: './plans.component.scss'
})
export class PlansComponent {
  readonly currentPlan = this.authService.user?.plan;
  readonly isPremium = this.currentPlan === 'premium';

  /** Links that fit in 24 hours, one mark each. The tape of Premium has no end: it runs off the screen. */
  private readonly free = { id: 'free', name: 'Free', price: '$0', marks: this.marks(5) };
  private readonly premium = { id: 'premium', name: 'Premium', price: '$4.99', marks: this.marks(60) };
  readonly plans = this.isPremium ? [this.premium, this.free] : [this.free, this.premium];

  readonly shared = [
    { name: 'Expiry', value: "Your links don't expire" },
    { name: 'Editing', value: 'Change the destination or the title at any time and keep the same short link' },
    { name: 'Clicks', value: 'Totals for each link and for all of them' }
  ];
  readonly premiumOnly = [
    { name: 'Clicks per day', value: 'A graph of the last 7, 30 or 90 days' },
    { name: 'Comparison', value: 'Your clicks next to those of the previous period' },
    { name: 'Statistics per link', value: 'Referrers, platforms and browsers' },
    { name: 'QR codes', value: 'One for each link, to download' }
  ];

  constructor(private authService: AuthService, public statsService: StatsService) {}

  private marks(count: number): number[] {
    return Array.from({ length: count }, (_, i) => i + 1);
  }
}

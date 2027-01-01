import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss'
})
export class PricingComponent {
  readonly user = toSignal(inject(AuthService).user$);

  readonly plans = ['No account', 'Free', 'Premium'];
  /** One value per plan, in the same order. */
  readonly rows = [
    { name: 'Price', values: ['$0', '$0', '$4.99 a month'], strong: true },
    { name: 'New links in 24 hours', values: ['1', '5', 'Unlimited'], strong: true },
    { name: 'A link works for', values: ['24 hours', 'Until you delete it', 'Until you delete it'] },
    { name: 'What you can edit', values: ['Nothing', 'Where it goes and its title', 'Where it goes and its title'] },
    {
      name: 'Clicks on all your links',
      values: ['Not counted', 'All time, 30 days, 7 days, 24 hours', 'The same, compared with the period before']
    },
    { name: 'Clicks per day', values: ['None', 'None', 'A graph'] },
    {
      name: 'Clicks on each link',
      values: ['Not counted', 'The total', 'The total, with referrers, platforms and browsers']
    },
    { name: 'QR codes', values: ['None', 'None', 'For every link'] }
  ];

  /** Shown quieter than the rest. */
  readonly nothing = ['None', 'Nothing', 'Not counted'];

  /** More than fit on the widest screen. */
  readonly marks = Array.from({ length: 30 }, (_, i) => i + 1);
}

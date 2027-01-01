import { Component, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-plans',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './plans.component.html'
})
export class PlansComponent {
  readonly currentPlan = this.authService.user?.plan;

  readonly plans = [
    { id: 'free', name: 'Free', price: '$0', features: ['5 links per day', 'Access to stats dashboard'] },
    {
      id: 'premium',
      name: 'Premium',
      price: '$4.99',
      features: ['Unlimited links', 'Clicks graph and statistics of each link', 'QR codes support']
    }
  ];

  constructor(private authService: AuthService) {}
}

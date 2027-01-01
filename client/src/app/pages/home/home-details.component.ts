import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { shortLinkText } from '../../helpers/short-link';

const LONG =
  'https://www.example.com/collections/spring-2027/products/linen-overshirt-olive' +
  '?utm_source=newsletter&utm_medium=email&utm_campaign=spring-launch&variant=4471920385&ref=header-banner-wide-02&size=medium';

/** What follows the shortener on the home page. */
@Component({
  selector: 'app-home-details',
  imports: [RouterLink],
  templateUrl: './home-details.component.html',
  styleUrl: './home-details.component.scss'
})
export class HomeDetailsComponent {
  readonly loggedIn = input(false);

  readonly long = LONG;
  readonly short = shortLinkText('Ab3xK9');
  readonly kept = LONG.slice(0, this.short.length);
  readonly rest = LONG.slice(this.short.length);
  /** More days than fit on the widest screen. */
  readonly days = Array.from({ length: 30 }, (_, i) => i + 1);
}

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LinksStore } from '../../services/links-store';
import { LinkRowComponent } from '../link-row/link-row.component';

/** The latest links, to copy one quickly. Searching and managing them is the job of the Links page. */
@Component({
  selector: 'app-links-list',
  imports: [RouterLink, LinkRowComponent],
  templateUrl: './links-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './links-list.component.scss'
})
export class LinksListComponent {
  readonly premium = this.authService.user?.plan === 'premium';

  /** The page provides and loads the store, because it also needs to know whether there are links at all. */
  constructor(public store: LinksStore, private authService: AuthService) {}
}

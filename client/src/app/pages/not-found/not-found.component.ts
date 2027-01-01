import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WordmarkComponent } from '../../components/wordmark/wordmark.component';

/** For wrong addresses, and for the visitors of a short link that is unknown or has expired. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, WordmarkComponent],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss'
})
export class NotFoundComponent {
  readonly marks = Array.from({ length: 7 }, (_, i) => (i + 1) * 50);
}

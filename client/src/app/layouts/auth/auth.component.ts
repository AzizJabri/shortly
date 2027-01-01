import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WordmarkComponent } from '../../components/wordmark/wordmark.component';

/** Every account page: the form beside a tape that runs down the page. */
@Component({
  selector: 'app-auth',
  imports: [RouterOutlet, WordmarkComponent],
  templateUrl: './auth.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './auth.component.scss'
})
export class AuthComponent {
  readonly marks = Array.from({ length: 30 }, (_, i) => (i + 1) * 10);
}

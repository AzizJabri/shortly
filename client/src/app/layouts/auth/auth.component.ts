import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WordmarkComponent } from '../../components/wordmark/wordmark.component';

/** Every account page: the form beside a tape that runs down the page. */
@Component({
  selector: 'app-auth',
  imports: [RouterOutlet, WordmarkComponent],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss'
})
export class AuthComponent {
  readonly marks = Array.from({ length: 30 }, (_, i) => (i + 1) * 10);
}

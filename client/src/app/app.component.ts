import { AsyncPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { map, of, startWith, switchMap, timer } from 'rxjs';
import { AlertComponent } from './components/alert/alert.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AsyncPipe, AlertComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  /** While the session is loading: the text to show, after a while the backend is probably waking up. */
  readonly loading$ = this.authService.user$.pipe(
    switchMap(user =>
      user === undefined
        ? timer(3000).pipe(
            map(() => 'Waking the server up. The first visit can take up to a minute.'),
            startWith(''),
            map(text => ({ text }))
          )
        : of(null)
    )
  );

  constructor(private authService: AuthService) {
    this.authService.loadUser().subscribe();
  }
}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WordmarkComponent } from '../wordmark/wordmark.component';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, WordmarkComponent],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {}

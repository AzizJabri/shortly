import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** The name, getting narrower letter by letter. */
@Component({
  selector: 'app-wordmark',
  imports: [RouterLink],
  template: `
    <a [routerLink]="link" aria-label="Shortly, home">
      <span aria-hidden="true">@for (letter of letters; track letter.char) {<i [style.font-stretch.%]="letter.width">{{ letter.char }}</i>}</span>
    </a>
  `,
  styles: `
    :host { display: inline-flex; }
    a { align-items: center; display: inline-flex; font-size: 1.65rem; font-weight: 900; letter-spacing: -0.03em;
      line-height: 1; min-height: 44px; text-decoration: none; white-space: nowrap; }
    i { font-style: normal; }
  `
})
export class WordmarkComponent {
  @Input() link = '/';
  readonly letters = [...'shortly'].map((char, i) => ({ char, width: 125 - i * 10.5 }));
}

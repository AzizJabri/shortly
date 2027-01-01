import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/**
 * A password input with its label and a button that shows what was typed.
 * Content marked `hint` goes between the label and the input, the rest (the error) below the input.
 */
@Component({
  selector: 'app-password-field',
  imports: [ReactiveFormsModule],
  template: `
    <div class="field">
      <label [for]="inputId()">{{ label() }}</label>
      <ng-content select="[hint]" />
      <div class="box">
        <input class="input" [id]="inputId()" [type]="shown() ? 'text' : 'password'" [autocomplete]="autocomplete()"
          [formControl]="control()" [attr.aria-invalid]="invalid()" [attr.aria-describedby]="describedBy()"
          autocapitalize="none" spellcheck="false" />
        <button type="button" class="btn btn--plain" [attr.aria-controls]="inputId()" (click)="shown.set(!shown())">
          {{ shown() ? 'Hide' : 'Show' }}<span class="sr-only">&ngsp;{{ label().toLowerCase() }}</span>
        </button>
      </div>
      <ng-content />
    </div>
  `,
  styles: `
    :host { display: block; }
    .box { display: grid; }
    .input, .btn { grid-area: 1 / 1; }
    .input { padding-right: 76px; }
    .btn { align-self: center; justify-self: end; margin-right: 2px; min-width: 68px; }
  `
})
export class PasswordFieldComponent {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly autocomplete = input.required<'current-password' | 'new-password'>();
  /** Ids of the hint and the error. */
  readonly describedBy = input.required<string>();
  readonly invalid = input(false);

  readonly shown = signal(false);
}

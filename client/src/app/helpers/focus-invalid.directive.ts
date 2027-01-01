import { Directive, ElementRef, inject } from '@angular/core';

/** Moves the focus to the first field with an error after a form was submitted. */
@Directive({
  selector: 'form[appFocusInvalid]',
  host: { '(submit)': 'onSubmit()' }
})
export class FocusInvalidDirective {
  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;

  onSubmit(): void {
    // The fields are marked when the page is rendered again.
    setTimeout(() => this.form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus());
  }
}

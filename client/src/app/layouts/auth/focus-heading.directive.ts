import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/** For the heading of content that replaces a form: takes the focus, so that the change is read out. */
@Directive({
  selector: 'h1[appFocusHeading]',
  host: { tabindex: '-1', style: 'outline: none' }
})
export class FocusHeadingDirective {
  constructor() {
    const heading = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => heading.focus());
  }
}

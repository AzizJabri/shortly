import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WordmarkComponent } from '../../components/wordmark/wordmark.component';

/** Every account page: the form beside a tape that is pulled out as far as the form is long, in pixels. */
@Component({
  selector: 'app-auth',
  // The pages inside change plain fields, which an OnPush parent would hide.
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, WordmarkComponent],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss'
})
export class AuthComponent implements AfterViewInit {
  readonly marks = Array.from({ length: 30 }, (_, i) => (i + 1) * 100);
  /** Distance from the top of the page to the end of the content. */
  readonly pulled = signal(0);

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly observer = new ResizeObserver(() => {
    const { offsetTop, offsetHeight } = this.content().nativeElement;
    this.pulled.set(offsetTop + offsetHeight);
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.observer.disconnect());
  }

  ngAfterViewInit(): void {
    this.observer.observe(this.content().nativeElement);
  }
}

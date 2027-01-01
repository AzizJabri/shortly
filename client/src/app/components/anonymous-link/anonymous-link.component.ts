import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { shortLink, shortLinkText } from '../../helpers/short-link';
import { AnonymousLink } from '../../models/anonymous-link';
import { CopyButtonComponent } from '../copy-button/copy-button.component';
import { DestinationComponent } from '../destination/destination.component';
import { TapeComponent } from '../tape/tape.component';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The link of a visitor without an account: how short it is when it has just been made, how long it still lasts after that. */
@Component({
  selector: 'app-anonymous-link',
  imports: [CopyButtonComponent, DatePipe, DestinationComponent, RouterLink, TapeComponent],
  templateUrl: './anonymous-link.component.html',
  styleUrl: './anonymous-link.component.scss'
})
export class AnonymousLinkComponent {
  readonly link = input.required<AnonymousLink>();
  /** What the visitor pasted, when the link was made just now. */
  readonly pasted = input('');
  /** The visitor tried to make another one. */
  readonly refused = input(false);
  readonly loggedIn = input(false);
  readonly expired = output<void>();

  readonly href = computed(() => shortLink(this.link().short_url));
  readonly text = computed(() => shortLinkText(this.link().short_url));
  readonly expiresAt = computed(() => Date.parse(this.link().createdAt) + DAY);

  private readonly now = signal(Date.now());
  private readonly minutesLeft = computed(() => Math.max(0, Math.ceil((this.expiresAt() - this.now()) / MINUTE)));
  readonly hoursLeft = computed(() => Math.min(24, this.minutesLeft() / 60));
  readonly timeLeft = computed(() => {
    const hours = Math.floor(this.minutesLeft() / 60);
    const minutes = this.minutesLeft() % 60;
    const parts = [hours && `${hours} ${hours === 1 ? 'hour' : 'hours'}`, minutes && `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`];
    return parts.filter(Boolean).join(' ') || '0 minutes';
  });
  readonly marks = [6, 12, 18];

  /** Width of the short link in em, so that it can be as large as the box allows and stay on one line. */
  readonly em = signal(14);
  private readonly shown = viewChild.required<ElementRef<HTMLElement>>('shown');
  private readonly copyButton = viewChild.required(CopyButtonComponent, { read: ElementRef });

  constructor() {
    const timer = setInterval(() => {
      this.now.set(Date.now());
      if (this.expiresAt() <= Date.now()) {
        clearInterval(timer);
        this.expired.emit();
      }
    }, MINUTE / 4);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    afterNextRender(() => {
      this.measure();
      document.fonts.ready.then(() => this.measure());
    });
  }

  focusCopy(): void {
    this.copyButton().nativeElement.querySelector('button').focus({ preventScroll: true });
  }

  private measure(): void {
    const text = this.shown().nativeElement;
    const width = text.getBoundingClientRect().width / parseFloat(getComputedStyle(text).fontSize);
    if (width) {
      this.em.set(width);
    }
  }
}

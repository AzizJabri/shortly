import { Component, computed, input } from '@angular/core';

const TAIL = 14;

/** A long url on one line, condensed and cut in the middle so that the domain and the ending stay readable. */
@Component({
  selector: 'app-destination',
  template: `<a [href]="url()" [title]="url()" target="_blank" rel="noopener noreferrer"><span class="head">{{ parts().head }}</span><span class="tail">{{ parts().tail }}</span></a>`,
  styles: `
    :host { display: block; min-width: 0; }
    a { color: var(--ink-2); display: flex; font-size: 1.0625rem; font-stretch: 66%; max-width: 100%; text-decoration: none; width: fit-content; }
    a:hover { text-decoration: underline; }
    .head { overflow: hidden; text-overflow: ellipsis; white-space: pre; }
    .tail { flex: none; white-space: pre; }
  `
})
export class DestinationComponent {
  readonly url = input.required<string>();

  readonly parts = computed(() => {
    const shown = this.url().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
    const cut = shown.length > TAIL * 2 ? shown.length - TAIL : shown.length;
    return { head: shown.slice(0, cut), tail: shown.slice(cut) };
  });
}

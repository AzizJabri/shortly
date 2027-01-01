import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Stands where a Premium feature would be. It says so plainly, Premium can't be bought yet. */
@Component({
  selector: 'app-upgrade-prompt',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <p><b>{{ message }}</b> Premium isn't on sale yet. <a routerLink="/plans">See what's in each plan</a></p>
  `,
  styles: `
    :host { border-block: 1px solid var(--rule-strong); display: block; padding: var(--s4) 0; }
  `
})
export class UpgradePromptComponent {
  @Input({ required: true }) message = '';
}

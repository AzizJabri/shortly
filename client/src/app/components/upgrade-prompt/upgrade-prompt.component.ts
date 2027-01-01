import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-upgrade-prompt',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="flex flex-col justify-center items-center text-center py-16 px-4">
      <h2 class="text-2xl py-2">{{ message }}</h2>
      <a routerLink="/plans" class="btn btn-primary py-2">See plans</a>
    </div>
  `
})
export class UpgradePromptComponent {
  @Input({ required: true }) message = '';
}

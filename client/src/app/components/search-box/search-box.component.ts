import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, merge, Subject } from 'rxjs';

/** Emits the search text while typing (debounced) and immediately on Enter. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-search-box',
  imports: [ReactiveFormsModule],
  template: `
    <form role="search" (submit)="submit($event)">
      <input type="search" class="input" [placeholder]="label" [attr.aria-label]="label" [formControl]="control">
    </form>
  `
})
export class SearchBoxComponent {
  @Input({ required: true }) label = '';
  @Output() searched = new EventEmitter<string>();

  readonly control = new FormControl('', { nonNullable: true });
  private readonly submitted = new Subject<string>();

  constructor() {
    merge(this.control.valueChanges.pipe(debounceTime(300)), this.submitted)
      .pipe(distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(text => this.searched.emit(text));
  }

  submit(event: Event): void {
    event.preventDefault();
    this.submitted.next(this.control.value);
  }
}

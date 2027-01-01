import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, merge, Subject } from 'rxjs';

let nextId = 0;

/** Emits the search text while typing (debounced) and immediately on Enter. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-search-box',
  imports: [ReactiveFormsModule],
  template: `
    <form role="search" (submit)="submit($event)">
      <label [for]="id">{{ label }}</label>
      <input #input type="search" class="input" autocomplete="off" [id]="id" [formControl]="control">
    </form>
  `,
  styles: `
    form { align-items: center; display: flex; gap: var(--s3); }
    label { flex: none; font-weight: 600; }
    .input { height: 44px; }
  `
})
export class SearchBoxComponent {
  @Input({ required: true }) label = '';
  @Output() searched = new EventEmitter<string>();

  readonly id = `search-${nextId++}`;

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  readonly control = new FormControl('', { nonNullable: true });
  private readonly submitted = new Subject<string>();

  constructor() {
    merge(this.control.valueChanges.pipe(debounceTime(300)), this.submitted)
      .pipe(distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(text => this.searched.emit(text));
  }

  /** Clears the search and is ready for another one. */
  clear(): void {
    this.input().nativeElement.focus();
    this.control.setValue('');
    this.submitted.next('');
  }

  submit(event: Event): void {
    event.preventDefault();
    this.submitted.next(this.control.value);
  }
}

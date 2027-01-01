import { Component, EventEmitter, inject, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { httpUrl, notBlank } from '../../helpers/validators';
import { Link } from '../../models/link';
import { DestinationComponent } from '../destination/destination.component';
import { FieldErrorComponent } from '../field-error/field-error.component';
import { TapeComponent } from '../tape/tape.component';

export interface LinkFormValue {
  title: string;
  long_url: string;
}

/** Form shared by the pages that create and edit a link. What is projected goes next to the button. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-link-form',
  imports: [ReactiveFormsModule, DestinationComponent, FieldErrorComponent, TapeComponent],
  templateUrl: './link-form.component.html',
  styleUrl: './link-form.component.scss'
})
export class LinkFormComponent implements OnInit {
  @Input({ required: true }) submitLabel = '';
  @Input() longLabel = 'Long link';
  @Input() link?: Link;
  @Input() loading = false;
  @Output() saved = new EventEmitter<LinkFormValue>();

  submitted = false;

  readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [notBlank, Validators.maxLength(100)]],
    long_url: ['', [notBlank, httpUrl]]
  });

  ngOnInit(): void {
    if (this.link) {
      this.form.setValue({ title: this.link.title, long_url: this.link.long_url });
    }
  }

  /** Suggests the site's name as the title, until the user has written one. */
  suggestTitle(): void {
    const { title, long_url } = this.form.controls;
    if (!title.value && title.pristine && long_url.valid) {
      title.setValue(new URL(long_url.value.trim()).hostname.replace(/^www\./, '').slice(0, 100));
    }
  }

  onSubmit(): void {
    this.submitted = true;
    // With Enter in the first field there was no blur.
    this.suggestTitle();
    if (this.form.invalid || this.loading) {
      return;
    }
    const { title, long_url } = this.form.getRawValue();
    this.saved.emit({ title: title.trim(), long_url: long_url.trim() });
  }
}

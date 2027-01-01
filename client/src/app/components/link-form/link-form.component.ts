import { Component, EventEmitter, inject, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { httpUrl, notBlank } from '../../helpers/validators';
import { Link } from '../../models/link';
import { FieldErrorComponent } from '../field-error/field-error.component';

export interface LinkFormValue {
  title: string;
  long_url: string;
}

/** Form shared by the pages that create and edit a link. */
@Component({
  selector: 'app-link-form',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './link-form.component.html'
})
export class LinkFormComponent implements OnInit {
  @Input({ required: true }) heading = '';
  @Input({ required: true }) description = '';
  @Input({ required: true }) submitLabel = '';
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

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { title, long_url } = this.form.getRawValue();
    this.saved.emit({ title: title.trim(), long_url: long_url.trim() });
  }
}

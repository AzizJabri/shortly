import { Component, Input } from '@angular/core';
import { shortLink } from '../../helpers/short-link';
import { AnonymousLink } from '../../models/anonymous-link';
import { CopyButtonComponent } from '../copy-button/copy-button.component';

@Component({
  selector: 'app-anonymous-link',
  standalone: true,
  imports: [CopyButtonComponent],
  templateUrl: './anonymous-link.component.html',
  styleUrl: './anonymous-link.component.scss'
})
export class AnonymousLinkComponent {
  @Input({ required: true }) link!: AnonymousLink;

  readonly shortLink = shortLink;
}

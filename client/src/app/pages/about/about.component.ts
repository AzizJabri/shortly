import { Component } from '@angular/core';
import { shortLinkText } from '../../helpers/short-link';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss'
})
export class AboutComponent {
  readonly length = shortLinkText('Ab3xK9').length;
}

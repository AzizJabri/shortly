import { Component } from '@angular/core';
import { LinkCreatorComponent } from '../../../components/link-creator/link-creator.component';

@Component({
  selector: 'app-create',
  imports: [LinkCreatorComponent],
  templateUrl: './create.component.html',
  styles: `h1 { margin-bottom: var(--s6); }`
})
export class CreateComponent {}

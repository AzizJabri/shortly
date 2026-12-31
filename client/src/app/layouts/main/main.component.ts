import { Component } from '@angular/core';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { RouterOutlet } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-main',
  standalone: true,
  imports: [NavbarComponent, FooterComponent, RouterOutlet],
  templateUrl: './main.component.html',
  styleUrl: './main.component.scss'
})
export class MainComponent {
  isLoading = false;
  text = '';
  constructor(public authService: AuthService) {}

  ngOnInit() {
    this.authService.isLoading$.subscribe((loading: boolean) => {
      this.isLoading = loading;
    });
    setTimeout(() => {
      this.text = 'Please wait while our backend is starting...';
    }, 3000);
  }
}

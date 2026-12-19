import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Api } from './api';

@Component({
  selector: 'campus-app',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly api = inject(Api);
  private readonly router = inject(Router);

  async signOut() {
    await this.api.signOut();
    if (this.router.url.startsWith('/create')) {
      await this.router.navigateByUrl('/');
    }
  }

  nextPage() {
    return this.router.url.startsWith('/events/') ? this.router.url : '/';
  }
}

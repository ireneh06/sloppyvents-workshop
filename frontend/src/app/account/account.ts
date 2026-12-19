import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, message } from '../api';

@Component({
  imports: [RouterLink],
  templateUrl: './account.html',
  styleUrl: './account.css'
})
export class Account {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute).snapshot;
  readonly signup = this.route.routeConfig?.path === 'signup';
  readonly busy = signal(false);
  readonly error = signal('');

  async submit(event: SubmitEvent) {
    event.preventDefault();
    const form = new FormData(event.target as HTMLFormElement);
    const next = this.route.queryParamMap.get('next') ?? '';
    this.busy.set(true);
    try {
      await this.api.signIn(String(form.get('email')), String(form.get('password')),
        this.signup ? String(form.get('name')) : undefined);
      await this.router.navigateByUrl(next === '/create' || /^\/events\/\d+$/.test(next) ? next : '/');
    } catch (error) {
      this.error.set(message(error));
    } finally {
      this.busy.set(false);
    }
  }
}

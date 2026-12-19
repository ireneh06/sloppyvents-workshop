import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, message } from '../api';

@Component({
  imports: [RouterLink],
  templateUrl: './create-event.html',
  styleUrl: './create-event.css'
})
export class CreateEvent {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly error = signal('');
  readonly busy = signal(false);

  async submit(event: SubmitEvent) {
    event.preventDefault();
    const form = new FormData(event.target as HTMLFormElement);
    const date = new Date(String(form.get('startsAt')));
    if (date.getTime() <= Date.now()) {
      this.error.set('Choose a date in the future.');
      return;
    }
    form.set('startsAt', date.toISOString());
    this.error.set('');
    this.busy.set(true);
    try {
      const created = await this.api.create(form);
      await this.router.navigate(['/events', created.id]);
    } catch (error) {
      this.error.set(message(error));
      await this.api.session().catch(() => undefined);
      if (!this.api.student()) {
        await this.router.navigate(['/signin'], { queryParams: { next: '/create' } });
      }
    } finally {
      this.busy.set(false);
    }
  }
}

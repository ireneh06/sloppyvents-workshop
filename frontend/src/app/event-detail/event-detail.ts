import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, EventView, message } from '../api';
import { EventPoster } from '../event-poster/event-poster';

@Component({
  imports: [DatePipe, RouterLink, EventPoster],
  templateUrl: './event-detail.html',
  styleUrl: './event-detail.css'
})
export class EventDetail {
  readonly api = inject(Api);
  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly event = signal<EventView | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly registered = computed(() =>
    this.event()?.attendees.some(person => person.id === this.api.student()?.id));

  ngOnInit() {
    this.loadEvent();
  }

  private async loadEvent() {
    try {
      this.event.set(await this.api.event(this.id));
    } catch (error) {
      this.error.set(message(error));
    }
  }

  async register() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.register(this.id);
    } catch (error) {
      this.error.set(message(error));
      await this.api.session().catch(() => undefined);
    } finally {
      await this.loadEvent();
      this.busy.set(false);
    }
  }
}

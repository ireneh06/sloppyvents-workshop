import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Api, EventView, message } from '../api';
import { EventPoster } from '../event-poster/event-poster';

@Component({
  imports: [DatePipe, RouterLink, EventPoster],
  templateUrl: './event-list.html',
  styleUrl: './event-list.css'
})
export class EventList {
  private readonly api = inject(Api);
  readonly events = signal<EventView[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly matches = computed(() => {
    const term = this.search().trim().toLowerCase();
    return new Set(this.events().filter(event =>
      (event.title + ' ' + event.description).toLowerCase().includes(term)));
  });

  async ngOnInit() {
    try {
      this.events.set(await this.api.upcoming());
    } catch (error) {
      this.error.set(message(error));
    } finally {
      this.loading.set(false);
    }
  }
}

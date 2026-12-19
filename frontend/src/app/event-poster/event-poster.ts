import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'event-poster',
  templateUrl: './event-poster.html',
  styleUrl: './event-poster.css'
})
export class EventPoster {
  readonly eventId = input.required<number>();
  readonly failed = signal(false);
}

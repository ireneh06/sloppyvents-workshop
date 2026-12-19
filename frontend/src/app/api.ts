import { Injectable, signal } from '@angular/core';

export interface Student {
  id: number;
  name: string;
}

export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  startsAt: string;
  capacity: number;
  remainingSeats: number;
}

export interface EventView extends CampusEvent {
  attendees: Student[];
}

export function message(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api' + path, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || 'Request failed. Please try again.');
  }
  return data;
}

@Injectable({ providedIn: 'root' })
export class Api {
  readonly student = signal<Student | null>(null);

  async session() {
    this.student.set(await request<Student | null>('/session'));
  }

  async signIn(email: string, password: string, name?: string) {
    const credentials = { email, password };
    this.student.set(await request<Student>(name ? '/users' : '/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(name ? { name, credentials } : credentials)
    }));
  }

  async signOut() {
    await request('/session', { method: 'DELETE' });
    this.student.set(null);
  }

  // Optimized:
  async upcoming(): Promise<EventView[]> {
    const events = await request<CampusEvent[]>('/events');
    return events.map(event => ({ ...event, attendees: [] }));
  }

  async event(id: number) {
    const event = await request<CampusEvent>('/events/' + id);
    return this.loadDetails(event);
  }

  private async loadDetails(event: CampusEvent): Promise<EventView> {
    const attendees = await request<Student[]>('/events/' + event.id + '/attendees');
    return { ...event, attendees };
  }

  create(form: FormData) {
    return request<CampusEvent>('/events', { method: 'POST', body: form });
  }

  register(id: number) {
    return request<void>('/events/' + id + '/registrations', { method: 'POST' });
  }
}

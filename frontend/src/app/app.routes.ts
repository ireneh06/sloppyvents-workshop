import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { Account } from './account/account';
import { Api } from './api';
import { CreateEvent } from './create-event/create-event';
import { EventDetail } from './event-detail/event-detail';
import { EventList } from './event-list/event-list';

function requireSignIn() {
  if (inject(Api).student()) {
    return true;
  }
  return inject(Router).createUrlTree(['/signin'], { queryParams: { next: '/create' } });
}

export const routes: Routes = [
  { path: '', component: EventList },
  { path: 'events/:id', component: EventDetail },
  { path: 'create', component: CreateEvent, canActivate: [requireSignIn] },
  { path: 'signin', component: Account },
  { path: 'signup', component: Account },
  { path: '**', redirectTo: '' }
];

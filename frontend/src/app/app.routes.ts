import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/role.guard';
import { AdminComponent } from './features/admin/admin.component';
import { LandingComponent } from './features/landing/landing.component';
import { OrgDashboardComponent } from './features/org/dashboard/org-dashboard.component';
import { LoginComponent } from './features/org/login/login.component';
import { OrgQueueControlComponent } from './features/org/queue-control/org-queue-control.component';
import { activeQueueGuard } from './features/public-queue/active-queue.guard';
import { PublicQueueComponent } from './features/public-queue/public-queue.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  {
    path: 'q/:id',
    component: PublicQueueComponent,
    canActivate: [activeQueueGuard]
  },
  { path: 'org/login', component: LoginComponent },
  {
    path: 'org/dashboard',
    component: OrgDashboardComponent,
    canActivate: [roleGuard('Organization')]
  },
  {
    path: 'org/queues/:id',
    component: OrgQueueControlComponent,
    canActivate: [roleGuard('Organization')]
  },
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [roleGuard('Admin')]
  },
  { path: '**', redirectTo: '' }
];

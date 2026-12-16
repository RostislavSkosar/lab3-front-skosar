import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login.component').then((module) => module.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard.component').then((module) => module.DashboardComponent),
  },
  {
    path: 'cabinets',
    canActivate: [authGuard],
    data: { resource: 'cabinets' },
    loadComponent: () => import('./pages/resource.component').then((module) => module.ResourceComponent),
  },
  {
    path: 'cables',
    canActivate: [authGuard],
    data: { resource: 'cables' },
    loadComponent: () => import('./pages/resource.component').then((module) => module.ResourceComponent),
  },
  {
    path: 'inspections',
    canActivate: [authGuard],
    data: { resource: 'inspections' },
    loadComponent: () => import('./pages/resource.component').then((module) => module.ResourceComponent),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/reports.component').then((module) => module.ReportsComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];

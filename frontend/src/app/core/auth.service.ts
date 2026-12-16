import { Injectable, signal } from '@angular/core';

const SESSION_KEY = 'lab3-demo-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUser = signal(this.readStoredUser());

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  userName(): string {
    return this.currentUser() ?? 'Гость';
  }

  userInitials(): string {
    return this.userName()
      .split(/[.\s_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase('ru-RU') ?? '')
      .join('');
  }

  login(username: string): void {
    const normalized = username.trim();
    sessionStorage.setItem(SESSION_KEY, normalized);
    this.currentUser.set(normalized);
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.currentUser.set(null);
  }

  private readStoredUser(): string | null {
    return sessionStorage.getItem(SESSION_KEY);
  }
}

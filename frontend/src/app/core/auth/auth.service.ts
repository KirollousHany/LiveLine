import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { LoginRequest, LoginResponse, UserRole } from './auth.models';

const TOKEN_KEY = 'liveline:token';
const ROLE_KEY = 'liveline:role';
const NAME_KEY = 'liveline:name';
const EXPIRES_KEY = 'liveline:expires';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(null);
  private readonly _role = signal<UserRole | null>(null);
  private readonly _displayName = signal<string | null>(null);
  private expiredSessionNoticePending = false;

  readonly token = this._token.asReadonly();
  readonly role = this._role.asReadonly();
  readonly displayName = this._displayName.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null);

  constructor() {
    const storedToken = this.readStorage(TOKEN_KEY);
    if (!storedToken) {
      return;
    }

    if (this.isTokenExpired(storedToken)) {
      this.clearStorage();
      this.expiredSessionNoticePending = true;
      return;
    }

    this._token.set(storedToken);
    this._role.set(this.readRole());
    this._displayName.set(this.readStorage(NAME_KEY));
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_BASE_URL}/api/auth/login`, request).pipe(
      tap((res) => {
        this._token.set(res.accessToken);
        this._role.set(res.role);
        this._displayName.set(res.displayName);
        this.expiredSessionNoticePending = false;
        this.writeStorage(TOKEN_KEY, res.accessToken);
        this.writeStorage(ROLE_KEY, res.role);
        this.writeStorage(NAME_KEY, res.displayName);
        this.writeStorage(EXPIRES_KEY, res.expiresAtUtc);
      })
    );
  }

  consumeExpiredSessionNotice(): boolean {
    if (!this.expiredSessionNoticePending) {
      return false;
    }
    this.expiredSessionNoticePending = false;
    return true;
  }

  /**
   * Checks whether the current token is present and still unexpired; clears storage if expired.
   */
  ensureValidSession(): 'valid' | 'expired' | 'anonymous' {
    const current = this._token();
    if (!current) {
      return 'anonymous';
    }
    if (this.isTokenExpired(current)) {
      this.clearSessionState();
      return 'expired';
    }
    return 'valid';
  }

  logout(): void {
    this.clearSessionState();
    void this.router.navigateByUrl('/org/login');
  }

  private clearSessionState(): void {
    this._token.set(null);
    this._role.set(null);
    this._displayName.set(null);
    this.clearStorage();
  }

  private clearStorage(): void {
    this.removeStorage(TOKEN_KEY);
    this.removeStorage(ROLE_KEY);
    this.removeStorage(NAME_KEY);
    this.removeStorage(EXPIRES_KEY);
  }

  private isTokenExpired(token: string): boolean {
    const jwtExpMs = this.readJwtExpirationMs(token);
    if (jwtExpMs !== null) {
      return jwtExpMs <= Date.now();
    }

    const storedExpires = this.readStorage(EXPIRES_KEY);
    if (!storedExpires) {
      return true;
    }
    const parsed = Date.parse(storedExpires);
    return Number.isNaN(parsed) || parsed <= Date.now();
  }

  private readJwtExpirationMs(token: string): number | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }

  private readRole(): UserRole | null {
    const raw = this.readStorage(ROLE_KEY);
    return raw === 'Admin' || raw === 'Organization' ? raw : null;
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors in private mode
    }
  }

  private removeStorage(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

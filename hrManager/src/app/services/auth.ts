import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth';

  constructor(private http: HttpClient) {}

  // ✅ SSR-safe check
  private canUseStorage(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  login(data: { email: string; password: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/login`, data).pipe(
      tap(res => {
        if (this.canUseStorage()) {
          localStorage.setItem('token', res.token);
          localStorage.setItem('role', res.role);
        }
      })
    );
  }

  getToken(): string | null {
    if (!this.canUseStorage()) return null;
    return localStorage.getItem('token');
  }

  getRole(): string | null {
    if (!this.canUseStorage()) return null;
    return localStorage.getItem('role');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout() {
    if (!this.canUseStorage()) return;
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  }
}
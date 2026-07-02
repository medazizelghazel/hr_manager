import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class Admin implements OnInit {
  stats: any;
  analytics: any;

  loading = true;
  error = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard() {
    this.loading = true;
    this.error = '';

    this.http.get('http://localhost:3000/api/admin/dashboard').subscribe({
      next: (res) => {
        this.stats = res;

        this.http.get('http://localhost:3000/api/admin/analytics').subscribe({
          next: (a) => {
            this.analytics = a;
            this.loading = false;
          },
          error: (err) => {
            console.error(err);
            // keep stats even if analytics fail
            this.analytics = null;
            this.loading = false;
          }
        });
      },
      error: (err) => {
        console.error(err);
        this.error = 'Failed to load dashboard';
        this.loading = false;
      }
    });
  }

  // helper for bar height (0..100)
  barHeight(present: number): string {
    const total = this.stats?.totalEmployees || 1;
    const pct = Math.round((present / total) * 100);
    return `${Math.max(3, Math.min(100, pct))}%`;
  }

  dayLabel(date: string): string {
    // "YYYY-MM-DD" -> "MM-DD"
    return date?.slice(5) || '';
  }
}
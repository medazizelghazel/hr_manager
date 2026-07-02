import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface HistoryRow {
  date: string;
  status: 'PRESENT' | 'ABSENT';
  check_in: string | null;
  check_out: string | null;
}

@Component({
  selector: 'app-employee-history',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './employee-history.html',
  styleUrls: ['./employee-history.css']
})
export class EmployeeHistory implements OnInit {
  loading = true;
  error = '';

  // YYYY-MM format for <input type="month">
  month = new Date().toISOString().slice(0, 7);

  rows: HistoryRow[] = [];

  private baseUrl = 'http://localhost:3000/api/attendance';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.load();
  }

  private monthRange(month: string) {
    const [y, m] = month.split('-').map(Number);
    const from = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate(); // m is 1-based here because Date(y, m, 0)
    const to = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  }

  load() {
    this.loading = true;
    this.error = '';

    const { from, to } = this.monthRange(this.month);

    this.http.get<HistoryRow[]>(`${this.baseUrl}/me?from=${from}&to=${to}`).subscribe({
      next: (res) => {
        this.rows = res;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = err?.error?.message || 'Failed to load history';
        this.loading = false;
      }
    });
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AttendanceService, AttendanceFilterStatus, AttendanceRow } from '../../services/attendance';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin-attendance',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-attendance.html',
  styleUrls: ['./admin-attendance.css']
})
export class AdminAttendance implements OnInit {
  loading = true;
  error = '';

  date = new Date().toISOString().split('T')[0];
  status: AttendanceFilterStatus = 'ALL';
  search = '';

  total = 0;
  present = 0;
  absent = 0;

  rows: AttendanceRow[] = [];

  constructor(private attendanceService: AttendanceService,  private http: HttpClient) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.attendanceService.getAdminAttendance(this.date, this.status, this.search).subscribe({
      next: (res) => {
        this.total = res.total;
        this.present = res.present;
        this.absent = res.absent;
        this.rows = res.rows;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = err?.error?.message || 'Failed to load attendance';
        this.loading = false;
      }
    });
  }
  exportPdf() {
  const params = new URLSearchParams({
    date: this.date,
    status: this.status,
    search: this.search || ''
  });

  this.http.get(`http://localhost:3000/api/attendance/admin/pdf?${params.toString()}`, { responseType: 'blob' })
    .subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${this.date}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
}
  clearSearch() {
    this.search = '';
    this.load();
  }
}
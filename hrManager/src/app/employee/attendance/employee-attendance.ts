import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AttendanceEmployeeService, TodayAttendance } from '../../services/attendance-employee';

@Component({
  selector: 'app-employee-attendance',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-attendance.html',
  styleUrls: ['./employee-attendance.css']
})
export class EmployeeAttendance implements OnInit {
  loading = true;
  actionLoading = false;
  error = '';
  info: TodayAttendance | null = null;

  constructor(private service: AttendanceEmployeeService) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.service.getToday().subscribe({
      next: (res) => {
        this.info = res;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = err?.error?.message || 'Failed to load today attendance';
        this.loading = false;
      }
    });
  }

  get canCheckIn(): boolean {
    return !!this.info && !this.info.check_in;
  }

  get canCheckOut(): boolean {
    return !!this.info && !!this.info.check_in && !this.info.check_out;
  }

  get statusText(): string {
    if (!this.info) return '';
    if (this.info.check_in && this.info.check_out) return 'Done for today ✅';
    if (this.info.check_in && !this.info.check_out) return `Checked in at ${this.info.check_in}`;
    return 'Not checked in yet';
  }

  doCheckIn() {
    this.error = '';
    this.actionLoading = true;

    this.service.checkIn().subscribe({
      next: () => {
        this.actionLoading = false;
        this.load();
      },
      error: (err) => {
        console.error(err);
        this.error = err?.error?.message || 'Check-in failed';
        this.actionLoading = false;
      }
    });
  }

  doCheckOut() {
    this.error = '';
    this.actionLoading = true;

    this.service.checkOut().subscribe({
      next: () => {
        this.actionLoading = false;
        this.load();
      },
      error: (err) => {
        console.error(err);
        this.error = err?.error?.message || 'Check-out failed';
        this.actionLoading = false;
      }
    });
  }
}
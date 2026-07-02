import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type AttendanceFilterStatus = 'ALL' | 'PRESENT' | 'ABSENT';

export interface AttendanceRow {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  username: string;
  status: 'PRESENT' | 'ABSENT';
  check_in?: string | null;
  check_out?: string | null;
}

export interface AdminAttendanceResponse {
  date: string;
  search: string;
  status: AttendanceFilterStatus;
  total: number;
  present: number;
  absent: number;
  rows: AttendanceRow[];
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private baseUrl = 'http://localhost:3000/api/attendance';

  constructor(private http: HttpClient) {}

  getAdminAttendance(date: string, status: AttendanceFilterStatus, search: string): Observable<AdminAttendanceResponse> {
    const params = new URLSearchParams({
      date,
      status,
      search: search || ''
    });

    return this.http.get<AdminAttendanceResponse>(`${this.baseUrl}/admin?${params.toString()}`);
  }
}
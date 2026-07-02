import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TodayAttendance {
  date: string;
  status: 'PRESENT' | 'ABSENT';
  check_in: string | null;
  check_out: string | null;
}

@Injectable({ providedIn: 'root' })
export class AttendanceEmployeeService {
  private baseUrl = 'http://localhost:3000/api/attendance';

  constructor(private http: HttpClient) {}

  getToday(): Observable<TodayAttendance> {
    return this.http.get<TodayAttendance>(`${this.baseUrl}/me/today`);
  }

  checkIn(): Observable<any> {
    return this.http.post(`${this.baseUrl}/check-in`, {});
  }

  checkOut(): Observable<any> {
    return this.http.post(`${this.baseUrl}/check-out`, {});
  }
}
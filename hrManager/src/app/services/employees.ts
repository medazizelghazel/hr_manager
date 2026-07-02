import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EmployeeDto {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  username: string;
}
export interface CreateEmployeePayload {
  first_name: string;
  last_name: string;
  phone: string;
  username: string;
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private baseUrl = 'http://localhost:3000/api/employees';

  constructor(private http: HttpClient) {}

  getAll(): Observable<EmployeeDto[]> {
    return this.http.get<EmployeeDto[]>(this.baseUrl);
  }

  create(payload: CreateEmployeePayload): Observable<any> {
    return this.http.post(this.baseUrl, payload);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
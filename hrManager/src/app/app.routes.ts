import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Admin } from './admin/admin';
import { Employee } from './employee/employee';
import { authGuard } from './guards/auth-guard';
import { AdminEmployees } from './admin/employees/admin-employees';
import { AdminAddEmployee } from './admin/employees/admin-add-employee';
import { AdminAttendance } from './admin/attendance/admin-attendance';
import { EmployeeAttendance } from './employee/attendance/employee-attendance';
import { EmployeeHistory } from './employee/history/employee-history';



export const routes: Routes = [
  { path: '', component: Login },

  { path: 'admin', component: Admin, canActivate: [authGuard], data: { role: 'ADMIN' } },
  { path: 'admin/employees', component: AdminEmployees, canActivate: [authGuard], data: { role: 'ADMIN' } },
  { path: 'admin/employees/add', component: AdminAddEmployee, canActivate: [authGuard], data: { role: 'ADMIN' } },
  { path: 'admin/attendance', component: AdminAttendance, canActivate: [authGuard], data: { role: 'ADMIN' } },
  { path: 'employee/attendance', component: EmployeeAttendance, canActivate: [authGuard], data: { role: 'EMPLOYEE' } },
  { path: 'employee', component: Employee, canActivate: [authGuard], data: { role: 'EMPLOYEE' } },
  { path: 'employee/attendance', component: EmployeeAttendance, canActivate: [authGuard], data: { role: 'EMPLOYEE' } },
  { path: 'employee/history', component: EmployeeHistory, canActivate: [authGuard], data: { role: 'EMPLOYEE' } },

  { path: '**', redirectTo: '' }
];
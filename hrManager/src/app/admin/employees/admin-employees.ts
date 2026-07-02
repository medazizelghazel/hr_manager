import { Component, OnInit, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { EmployeesService, EmployeeDto } from '../../services/employees';

@Component({
  selector: 'app-admin-employees',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-employees.html',
  styleUrls: ['./admin-employees.css']
})
export class AdminEmployees implements OnInit {
  employees: EmployeeDto[] = [];
  loading = true;
  error = '';

  constructor(
    private employeesService: EmployeesService,
    private router: Router,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.employeesService.getAll().subscribe({
      next: (res) => {
        this.zone.run(() => {
          this.employees = res;
          this.loading = false;
        });
      },
      error: (err) => {
        console.error(err);
        this.zone.run(() => {
          this.error = 'Failed to load employees';
          this.loading = false;
        });
      }
    });
  }

  goAdd() {
    this.router.navigate(['/admin/employees/add']);
  }

  remove(emp: EmployeeDto) {
    const ok = confirm(`Delete ${emp.first_name} ${emp.last_name}?`);
    if (!ok) return;

    this.employeesService.delete(emp.id).subscribe({
      next: () => this.load(),
      error: (err) => {
        console.error(err);
        alert('Failed to delete employee');
      }
    });
  }
}
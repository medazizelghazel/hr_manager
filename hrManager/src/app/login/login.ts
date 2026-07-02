import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {

  loginForm: FormGroup;
  message = '';

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required]],
      password: ['', [Validators.required]]
    });
  }

  onSubmit() {
    if (this.loginForm.invalid) return;

    this.auth.login(this.loginForm.value).subscribe({
      next: (res) => {
        console.log('role:', res.role, 'token prefix:', res.token?.slice(0, 12));

        const role = res.role;

        if (role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else if (role === 'EMPLOYEE') {
          this.router.navigate(['/employee']);
        } else {
          this.message = 'Unknown user role';
        }
      },
      error: (err) => {
        console.error(err);
        this.message = err.error?.message || 'Login failed';
      }
    });
  }
}
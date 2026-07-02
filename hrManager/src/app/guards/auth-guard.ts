import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (route, state) => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigate(['']);
    
    return false;
  }

  const userRole = auth.getRole();
  const requiredRole = route.data?.['role'];

  if (requiredRole && userRole?.toUpperCase() !== requiredRole.toUpperCase()) {
  router.navigate(['']);
  return false;
}

  return true;
};
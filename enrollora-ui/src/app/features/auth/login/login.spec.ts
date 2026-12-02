/// <reference types="jasmine" />
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError, NEVER } from 'rxjs';
import { Login } from './login';
import { AuthService } from '../../../core/auth/auth.service';
import { Router } from '@angular/router';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceSpy
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  // Test Case 1: Component should create
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Test Case 2: Login button should be disabled when form is empty
  it('should disable login button when form is empty', () => {
  const loginButton: HTMLButtonElement =
    fixture.nativeElement.querySelector('button[type="submit"]');

  fixture.detectChanges();

  expect(loginButton.disabled).toBeTruthy();
});

  // Test Case 3: Login button should remain disabled for invalid email
  it('should keep login button disabled for invalid email', () => {
    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="email"]');

    const passwordInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="password"]');

    const loginButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    emailInput.value = 'invalid-email';
    emailInput.dispatchEvent(new Event('input'));

    passwordInput.value = 'Password123';
    passwordInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();

    expect(loginButton.disabled).toBeTruthy();
  });

  // Test Case 4: Login button should be enabled for valid credentials
  it('should enable login button when email and password are valid', () => {
    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="email"]');

    const passwordInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="password"]');

    const loginButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    emailInput.value = 'test@example.com';
    emailInput.dispatchEvent(new Event('input'));

    passwordInput.value = 'Password123';
    passwordInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();

    expect(loginButton.disabled).toBeFalsy();
  });

  // Test Case 5: AuthService.login should receive entered credentials
it('should call AuthService.login with entered credentials', () => {
  const credentials = {
    email: 'test@example.com',
    password: 'Password123'
  };

  authService.login.and.returnValue(
    of({
      token: 'mock-token',
      role: 'Student',
      name: 'Test Student',
      email: 'test@example.com',
      expiresAt: '2026-12-31T23:59:59'
    })
  );

  component.loginRequest = credentials;

  component.onLogin();

  expect(authService.login).toHaveBeenCalledWith(credentials);
});

it('should display error message when login fails', () => {
  const errorResponse = {
    error: {
      detail: 'Invalid email or password'
    }
  };

  authService.login.and.returnValue(
    throwError(() => errorResponse)
  );

  component.onLogin();
  fixture.detectChanges();

  expect(component.errorMessage).toBe('Invalid email or password');
});

it('should show loading state while login is in progress', () => {
  authService.login.and.returnValue(NEVER);

  component.loginRequest = {
    email: 'test@example.com',
    password: 'Password123'
  };

  component.onLogin();
  fixture.detectChanges();

  expect(component.isLoading).toBeTrue();
  expect(fixture.nativeElement.textContent).toContain('Logging in...');
});

it('should navigate to admin dashboard when role is Administrator', () => {
  const router = TestBed.inject(Router);
  spyOn(router, 'navigate');

  authService.login.and.returnValue(
    of({
      token: 'mock-token',
      role: 'Administrator',
      name: 'Admin User',
      email: 'admin@example.com',
      expiresAt: '2026-12-31T23:59:59'
    })
  );

  component.loginRequest = {
    email: 'admin@example.com',
    password: 'Password123'
  };

  component.onLogin();

  expect(router.navigate).toHaveBeenCalledWith(['/admin/dashboard']);
});

it('should navigate to student dashboard when role is Student', () => {
  const router = TestBed.inject(Router);
  spyOn(router, 'navigate');

  authService.login.and.returnValue(
    of({
      token: 'mock-token',
      role: 'Student',
      name: 'Test Student',
      email: 'student@example.com',
      expiresAt: '2026-12-31T23:59:59'
    })
  );

  component.loginRequest = {
    email: 'student@example.com',
    password: 'Password123'
  };

  component.onLogin();

  expect(router.navigate).toHaveBeenCalledWith(['/student/dashboard']);
});

it('should clear previous error message when login is retried', () => {
  component.errorMessage = 'Invalid email or password';

  authService.login.and.returnValue(NEVER);

  component.loginRequest = {
    email: 'test@example.com',
    password: 'Password123'
  };

  component.onLogin();

  expect(component.errorMessage).toBe('');
  expect(component.isLoading).toBeTrue();
});
it('should reset loading state after successful login', () => {
  authService.login.and.returnValue(
    of({
      token: 'mock-token',
      role: 'Student',
      name: 'Test Student',
      email: 'test@example.com',
      expiresAt: '2026-12-31T23:59:59'
    })
  );

  component.loginRequest = {
    email: 'test@example.com',
    password: 'Password123'
  };

  component.isLoading = false;
  component.onLogin();

  expect(component.isLoading).toBeFalse();
});

it('should reset loading state after login failure', () => {
  authService.login.and.returnValue(
    throwError(() => ({
      error: {
        detail: 'Invalid email or password'
      }
    }))
  );

  component.loginRequest = {
    email: 'test@example.com',
    password: 'WrongPassword'
  };

  component.isLoading = false;
  component.onLogin();

  expect(component.isLoading).toBeFalse();
  expect(component.errorMessage).toBe('Invalid email or password');
});

it('should display backend message when detail is unavailable', () => {
  authService.login.and.returnValue(
    throwError(() => ({
      error: {
        message: 'Account is inactive'
      }
    }))
  );

  component.onLogin();

  expect(component.errorMessage).toBe('Account is inactive');
});

it('should display fallback message for unexpected login error', () => {
  authService.login.and.returnValue(
    throwError(() => ({
      error: {}
    }))
  );

  component.onLogin();

  expect(component.errorMessage).toBeTruthy();
  expect(component.isLoading).toBeFalse();
});
});


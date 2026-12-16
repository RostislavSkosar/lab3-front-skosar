import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-login',
  template: `
    <div class="login-brand">
      <a class="brand" routerLink="/login" aria-label="Учебный портал">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 42 42">
            <circle cx="21" cy="21" r="20" fill="#073b72" />
            <path d="M25 5 13 22h8l-4 15 13-20h-8l3-12Z" fill="#f3a712" />
            <circle cx="21" cy="21" r="18" fill="none" stroke="#fff" stroke-width="1.5" />
          </svg>
        </span>
        <span class="brand-copy">
          <strong>УЧЕБНЫЙ ПОРТАЛ</strong>
          <small>Электромонтаж и контроль</small>
        </span>
      </a>
      <a class="login-back-link" routerLink="/login">Лабораторная работа № 3</a>
    </div>

    <div class="login-columns">
      <section class="login-card">
        <div class="login-card-heading">
          <span class="login-icon" aria-hidden="true">↗</span>
          <div>
            <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ</p>
            <h1>Вход на портал</h1>
          </div>
        </div>
        <p class="login-lead">Введите имя пользователя и пароль для перехода к рабочему столу.</p>

        <div class="demo-alert" role="note">
          <span aria-hidden="true">i</span>
          <p><strong>Демонстрационный режим.</strong> Серверная авторизация не реализована: введённые данные не отправляются и не проверяются API.</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label class="form-label" for="username">Логин</label>
          <input
            id="username"
            class="form-control"
            type="text"
            formControlName="username"
            autocomplete="username"
            placeholder="Например, student"
            [class.invalid]="showError('username')"
          />
          @if (showError('username')) {
            <span class="field-error">
              @if (form.controls.username.hasError('required')) { Укажите логин. }
              @else if (form.controls.username.hasError('minlength')) { В логине должно быть не менее 3 символов. }
              @else { Используйте буквы, цифры и символы . _ @ + -. }
            </span>
          }

          <div class="password-label-row">
            <label class="form-label" for="password">Пароль</label>
            <span>Минимум 6 символов</span>
          </div>
          <input
            id="password"
            class="form-control"
            type="password"
            formControlName="password"
            autocomplete="current-password"
            placeholder="Введите пароль"
            [class.invalid]="showError('password')"
          />
          @if (showError('password')) {
            <span class="field-error">Пароль должен содержать не менее 6 символов.</span>
          }

          <button class="button button-primary login-submit" type="submit">Войти в кабинет <span aria-hidden="true">→</span></button>
        </form>

        <p class="login-footnote">Продолжая, вы переходите в локальную демонстрацию интерфейса.</p>
      </section>

      <aside class="login-info">
        <div class="portal-illustration" aria-hidden="true">
          <div class="illustration-orbit orbit-one"></div>
          <div class="illustration-orbit orbit-two"></div>
          <div class="illustration-panel">
            <div class="illustration-panel-top"><span></span><span></span><span></span></div>
            <div class="illustration-lines"><i></i><i></i><i></i></div>
            <div class="illustration-chart"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></div>
          </div>
          <span class="illustration-badge badge-check">✓</span>
          <span class="illustration-badge badge-bolt">ϟ</span>
        </div>
        <p class="eyebrow">УЧЕБНЫЙ ПРОЕКТ · ЛАБ 3</p>
        <h2>Всё под контролем</h2>
        <p>Единое пространство для учёта шкафов управления, кабельных линий и результатов осмотра.</p>
        <div class="login-feature"><span>01</span> Работа с данными Web API</div>
        <div class="login-feature"><span>02</span> Отчёты и сводная аналитика</div>
      </aside>
    </div>
    <footer class="login-footer">
      <span>Учебный портал · Лабораторная работа № 3</span>
      <span>Web API · Кабинеты АСУ ТП</span>
    </footer>
  `,
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = this.formBuilder.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[\p{L}\d._@+-]+$/u)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected showError(control: 'username' | 'password'): boolean {
    const field = this.form.controls[control];
    return field.invalid && (field.dirty || field.touched);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.auth.login(this.form.controls.username.value);
    void this.router.navigateByUrl('/dashboard');
  }
}

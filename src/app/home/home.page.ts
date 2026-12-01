import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';

import { passwordRecoveryPath } from '../password-recovery/recovery-link';
import { SupabaseService } from '../services/supabase.service';
import { minimumPasswordLength, passwordInstructions, passwordPattern } from '../services/password-policy';

type AuthMode = 'login' | 'register';
type LoginStep = 'email' | 'password';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: false
})
export class HomePage implements OnInit {

  mode: AuthMode = 'login';
  loginStep: LoginStep = 'email';
  loginForm!: FormGroup;
  registerForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  recoveryMessage = '';
  recoveryPending = false;
  readonly passwordInstructions = passwordInstructions;

  constructor(
    private readonly fb: FormBuilder,
    private readonly router: Router,
    private readonly supabase: SupabaseService
  ) {}

  async ngOnInit(): Promise<void> {
    this.criarFormularios();

    const { data } = await this.supabase.sessaoAtual();

    if (data.session) {
      await this.router.navigate(
        ['/dashboard'],
        { replaceUrl: true }
      );
    }
  }

  private criarFormularios(): void {
    this.loginForm = this.fb.group({
      email: [
        '',
        [Validators.required, Validators.email]
      ],
      password: [
        '',
        [Validators.required, Validators.minLength(6)]
      ]
    });

    this.registerForm = this.fb.group({
      name: ['', [Validators.required]],
      email: [
        '',
        [Validators.required, Validators.email]
      ],
      password: [
        '',
        [Validators.required, Validators.minLength(minimumPasswordLength), Validators.pattern(passwordPattern)]
      ],
      confirmation: ['', Validators.required],
      secondConfirmation: ['', Validators.required],
      acceptedTerms: [false, Validators.requiredTrue]
    });
  }

  setMode(mode: AuthMode): void {
    this.mode = mode;
    this.loginStep = 'email';
    this.errorMessage = '';
    this.successMessage = '';
    this.recoveryMessage = '';
    this.loginForm.reset();
    this.registerForm.reset();
  }

  onLoginNext(): void {
    const email = this.loginForm.get('email');

    if (email?.valid) {
      this.errorMessage = '';
      this.loginStep = 'password';
      return;
    }

    email?.markAsTouched();
  }

  async onPasswordRecovery(): Promise<void> {
    const email = this.loginForm.get('email');
    if (!email?.valid) {
      email?.markAsTouched();
      return;
    }
    if (this.recoveryPending) { return; }

    this.recoveryPending = true;
    this.recoveryMessage = '';
    try {
      const origin = Capacitor.isNativePlatform()
        ? 'https://nexus-aprendizado-em-ti.vercel.app'
        : window.location.origin;
      const redirectTo = new URL(`/${passwordRecoveryPath}`, origin).href;
      const { error } = await this.supabase.enviarRecuperacaoSenha(email.value.trim(), redirectTo);
      if (error) { throw error; }
      this.recoveryMessage = 'Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.';
    } catch {
      this.recoveryMessage = 'Não foi possível enviar o link. Tente novamente em instantes.';
    } finally {
      this.recoveryPending = false;
    }
  }

  async onLoginSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { email, password } =
      this.loginForm.getRawValue();

    try {
      const { error } = await this.supabase.login(
        email,
        password
      );

      if (error) {
        this.errorMessage =
          this.traduzirErro(error.message);
        return;
      }

      await this.router.navigate(
        ['/dashboard'],
        { replaceUrl: true }
      );
    } catch {
      this.errorMessage =
        'Não foi possível realizar o login.';
    } finally {
      this.isLoading = false;
    }
  }

  async onRegisterSubmit(): Promise<void> {
    if (this.isLoading) { return; }
    this.errorMessage = '';
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { name, email, password, confirmation, secondConfirmation } =
      this.registerForm.getRawValue();
    if (password !== confirmation || password !== secondConfirmation) {
      this.errorMessage = 'As duas confirmações precisam ser iguais à senha.';
      return;
    }

    this.isLoading = true;

    try {
      const { data, error } =
        await this.supabase.cadastrar(
          email,
          password,
          name
        );

      if (error) {
        this.errorMessage =
          this.traduzirErro(error.message);
        return;
      }

      if (data.session) {
        await this.router.navigate(
          ['/dashboard'],
          { replaceUrl: true }
        );
        return;
      }

      this.successMessage =
        'Cadastro realizado! Verifique seu e-mail para confirmar a conta.';
      this.mode = 'login';
      this.loginStep = 'email';
      this.loginForm.reset({ email });
      this.registerForm.reset();
    } catch {
      this.errorMessage =
        'Não foi possível criar a conta.';
    } finally {
      this.isLoading = false;
    }
  }

  traduzirErro(erro: string): string {
    if (erro.includes('Invalid login credentials')) {
      return 'E-mail ou senha incorretos.';
    }

    if (erro.includes('User already registered')) {
      return 'Este e-mail já está cadastrado.';
    }

    if (erro.includes('Email not confirmed')) {
      return 'Confirme seu e-mail antes de entrar.';
    }

    if (erro.includes('Password should be at least')) {
      return 'A senha não atende aos requisitos do serviço de autenticação.';
    }

    return erro;
  }

  hasError(
    form: FormGroup,
    field: string,
    error: string
  ): boolean {
    const control = form.get(field);

    return !!(
      control?.hasError(error) &&
      control.touched
    );
  }
}

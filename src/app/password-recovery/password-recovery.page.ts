import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

import { environment } from '../../environments/environment';
import { minimumPasswordLength, passwordInstructions, passwordPattern } from '../services/password-policy';
import { takeRecoveryTokens } from './recovery-link';

@Component({
  selector: 'app-password-recovery',
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule, RouterLink],
  templateUrl: './password-recovery.page.html',
  styleUrls: ['./password-recovery.page.scss']
})
export class PasswordRecoveryPage implements OnInit {
  readonly passwordInstructions = passwordInstructions;
  readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(minimumPasswordLength), Validators.pattern(passwordPattern)]],
    confirmation: ['', Validators.required],
    secondConfirmation: ['', Validators.required]
  });

  state: 'checking' | 'invalid' | 'ready' | 'complete' = 'checking';
  saving = false;
  errorMessage = '';
  private recoveryClient?: SupabaseClient;

  async ngOnInit(): Promise<void> {
    const tokens = takeRecoveryTokens();
    if (!tokens) {
      this.state = 'invalid';
      return;
    }

    try {
      const client = createClient(environment.supabaseUrl, environment.supabaseKey, {
        auth: {
          storageKey: 'nexus-password-recovery',
          detectSessionInUrl: false,
          persistSession: false,
          autoRefreshToken: false
        }
      });
      const { data, error } = await client.auth.setSession(tokens);
      if (error || !data.session) {
        this.state = 'invalid';
        return;
      }
      this.recoveryClient = client;
      this.state = 'ready';
    } catch {
      this.state = 'invalid';
    }
  }

  async save(): Promise<void> {
    const client = this.recoveryClient;
    if (!client || this.saving || this.state !== 'ready') { return; }

    this.errorMessage = '';
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.errorMessage = 'Preencha os três campos e siga os requisitos da nova senha.';
      return;
    }

    const { password, confirmation, secondConfirmation } = this.form.getRawValue();
    if (password !== confirmation || password !== secondConfirmation) {
      this.errorMessage = 'As duas confirmações precisam ser iguais à senha.';
      return;
    }

    this.saving = true;
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) {
        if (error.code === 'same_password') {
          this.errorMessage = 'Escolha uma senha diferente da anterior.';
        } else if (error.code === 'weak_password') {
          this.errorMessage = 'Escolha uma senha mais forte.';
        } else if (error.status === 401 || error.code === 'session_not_found') {
          this.recoveryClient = undefined;
          this.form.reset();
          this.state = 'invalid';
        } else {
          this.errorMessage = 'Não foi possível salvar a senha. Tente novamente.';
        }
        return;
      }

      this.recoveryClient = undefined;
      this.form.reset();
      this.state = 'complete';
    } catch {
      this.errorMessage = 'Não foi possível salvar a senha. Tente novamente.';
    } finally {
      this.saving = false;
    }
  }
}

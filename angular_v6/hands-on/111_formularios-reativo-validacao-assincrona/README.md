# Angular v6

## Aula 111 - Formulários Reativos: Validação Assíncrona

No Angular 6, a validação assíncrona em um **Formulário Reativo** é feita passando uma função ou classe que implementa `AsyncValidatorFn` (retornando `Observable<ValidationErrors null |>` ou `Promise<ValidationErrors null |>)` como o terceiro argumento do `FormControl` (ex.: `email: [null, [Validators.required, Validators.email], [this.emailJaExisteValidator()]]`).

Enquanto a requisição assíncrona está em andamento, o Angular marca o controle automaticamente com status `PENDING` (`control.pending === true` e `control.status === 'PENDING'`), e só conclui a validação quando o `Observable` emite um valor e completa (com `first()` ou `take(1)`).

### 1. Serviço que verifica se o e-mail já existe (`usuario.service.ts`)

Em um projeto real, esse método consulta o backend via `HttpClient`. Abaixo está um exemplo com `HttpClient` e `delay` / `map` do RxJS 6:

```TypeScript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {

  private readonly apiUrl = '/api/usuarios';

  constructor(private http: HttpClient) {}

  verificarEmailExistente(email: string): Observable<boolean> {
    const emailNormalizado = (email || '').trim().toLowerCase();

    // Exemplo real com HttpClient:
    // return this.http.get<{ existe: boolean }>(`${this.apiUrl}/verificar-email`, {
    //   params: { email: emailNormalizado }
    // }).pipe(
    //   map(res => res.existe)
    // );

    // Simulação local com RxJS 6 para teste imediato:
    const emailsCadastrados = ['ana.silva@empresa.com.br', 'suporte@empresa.com.br'];
    const existe = emailsCadastrados.indexOf(emailNormalizado) !== -1;

    return of(existe).pipe(delay(800));
  }
}
```

### 2. Validador assíncrono com RxJS 6 (`email-existente.validator.ts`)

No RxJS 6, operadores como `debounceTime`, `distinctUntilChanged`, `switchMap`, `map`, `catchError` e `first` vêm de `rxjs/operators`.

Um detalhe crítico no Angular é garantir que o `Observable` retornado pelo validador assíncrono complete (usando `first()` ou `take(1)`), pois o Angular aguarda a conclusão do fluxo para transição de `PENDING` para `VALID` ou `INVALID`:

```TypeScript
import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, of, timer } from 'rxjs';
import { catchError, first, map, switchMap } from 'rxjs/operators';
import { UsuarioService } from './usuario.service';

export function emailJaExisteValidator(
  usuarioService: UsuarioService,
  tempoDebounceMs: number = 400
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const valor = control.value;

    if (!valor) {
      return of(null);
    }

    return timer(tempoDebounceMs).pipe(
      switchMap(() => usuarioService.verificarEmailExistente(String(valor))),
      map(existe => (existe ? { emailJaExiste: true } : null)),
      catchError(() => of(null)),
      first()
    );
  };
}
```

  **Por que usar `timer(...)` + `switchMap?`**

    Evita disparar uma chamada HTTP a cada tecla digitada e cancela requisições anteriores pendentes se o usuário continuar alterando o e-mail.

### 3. Componente com formulário reativo (`cadastro-usuario.component.ts`)

Passamos `emailJaExisteValidator(this.usuarioService)` no array de validadores assíncronos do controle `email`:

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { emailJaExisteValidator } from './email-existente.validator';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-cadastro-usuario',
  templateUrl: './cadastro-usuario.component.html'
})
export class CadastroUsuarioComponent implements OnInit {

  formulario: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private usuarioService: UsuarioService
  ) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      nome: [null, Validators.required],
      email: [
        null,
        [Validators.required, Validators.email],
        [emailJaExisteValidator(this.usuarioService, 400)]
      ]
    });
  }

  get emailControl() {
    return this.formulario.get('email');
  }

  onSubmit() {
    if (this.formulario.valid) {
      console.log('Usuário válido para cadastro:', this.formulario.value);
    } else {
      this.emailControl.markAsTouched();
    }
  }
}
```

### 4. Template exibindo estado pendente e erro assíncrono (`cadastro-usuario.component.html`)

Enquanto `emailControl.pending` for `true`, o formulário permanece inválido e você pode exibir um feedback de verificação em andamento:

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="nome">Nome</label>
    <input id="nome" type="text" formControlName="nome" />
  </div>

  <div style="margin-top: 12px;">
    <label for="email">E-mail</label>
    <input id="email" type="email" formControlName="email" />

    <small *ngIf="emailControl.pending" style="color: #555; display: block; margin-top: 4px;">
      Verificando disponibilidade do e-mail...
    </small>

    <div *ngIf="!emailControl.pending && emailControl.invalid && (emailControl.dirty || emailControl.touched)" style="color: #c00; margin-top: 4px;">
      <small *ngIf="emailControl.hasError('required')" style="display: block;">
        O e-mail é obrigatório.
      </small>
      <small *ngIf="emailControl.hasError('email')" style="display: block;">
        Informe um endereço de e-mail válido.
      </small>
      <small *ngIf="emailControl.hasError('emailJaExiste')" style="display: block;">
        Este e-mail já está cadastrado.
      </small>
    </div>
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid || formulario.pending">
      Cadastrar
    </button>
  </div>

  <p>Status do e-mail: <strong>{{ emailControl.status }}</strong></p>
</form>
```

### Pontos de atenção no Angular 6

- **Ordem de execução (síncronos primeiro, assíncronos depois)**: no Angular, validadores assíncronos só são executados depois que todos os validadores síncronos (`Validators.required`, `Validators.email`) passam. Isso evita chamadas desnecessárias à API para textos que ainda não são e-mails válidos.
- **Desabilitar botão de submit também no estado `PENDING`**: um formulário com controle em `PENDING` não é considerado `VALID`. Incluir `|| formulario.pending` no `[disabled]` do botão evita envio prematuro antes da resposta da API.
- **Evitar re-checagem ao editar outros campos**: como o validador assíncrono está anexado ao controle `email` (e não ao `FormGroup`), alterar o campo `nome` não dispara nova verificação de e-mail.

## Prática

Colocando em prática o conteúdo apresentado em aula, será criado o serviço VerificaEmailService

```bash
# Criar o serviço VerificaEmailService
ng g s services/verifica-email
```
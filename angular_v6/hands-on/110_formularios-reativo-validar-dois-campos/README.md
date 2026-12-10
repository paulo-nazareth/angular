# Angular v6

## Aula 110 - Formulários Reativos: Validação Entre Dois Campos (Confirmar email)

No Angular 6, validar dois campos relacionados, como `email` e `confirmarEmail`, em um Formulário Reativo é feito com um validador em nível de `FormGroup` (`ValidatorFn`).

Quando o erro é anexado ao `FormGroup` (ex.: `{ emailsDiferentes: true }`), você consegue exibir uma mensagem centralizada ou verificar o erro no campo `confirmarEmail` sem duplicar regras soltas no template.

### 1. Validador customizado entre dois campos (`confirmar-email.validator.ts`)

No Angular 6 (TypeScript 2.7), o validador recebe o `AbstractControl` (que representa o `FormGroup`), lê os controles `email` e `confirmarEmail` e retorna null quando coincidirem ou um objeto de erro quando divergirem:

```TypeScript
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function camposIguaisValidator(campoOrigem: string, campoConfirmacao: string, chaveErro: string = 'camposDiferentes'): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const origemControl = group.get(campoOrigem);
    const confirmacaoControl = group.get(campoConfirmacao);

    if (!origemControl || !confirmacaoControl) {
      return null;
    }

    const valorOrigem = origemControl.value;
    const valorConfirmacao = confirmacaoControl.value;

    // Se ambos estiverem vazios, deixa o Validators.required cuidar da obrigatoriedade
    if (!valorOrigem && !valorConfirmacao) {
      return null;
    }

    return valorOrigem === valorConfirmacao
      ? null
      : { [chaveErro]: true };
  };
}
```

### 2. Componente com formulário reativo (cadastro-email.component.ts)

Passamos o validador como segundo argumento de `this.formBuilder.group({...}, { validator: ... })` (ou via `{ validators: [...] }` no Angular 6):

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { camposIguaisValidator } from './confirmar-email.validator';

@Component({
  selector: 'app-cadastro-email',
  templateUrl: './cadastro-email.component.html'
})
export class CadastroEmailComponent implements OnInit {

  formulario: FormGroup;

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group(
      {
        email: [null, [Validators.required, Validators.email]],
        confirmarEmail: [null, [Validators.required, Validators.email]]
      },
      {
        validator: camposIguaisValidator('email', 'confirmarEmail', 'emailsDiferentes')
      }
    );
  }

  get emailControl() {
    return this.formulario.get('email');
  }

  get confirmarEmailControl() {
    return this.formulario.get('confirmarEmail');
  }

  onSubmit() {
    if (this.formulario.valid) {
      console.log('E-mail confirmado com sucesso:', this.formulario.value);
    } else {
      this.emailControl.markAsTouched();
      this.confirmarEmailControl.markAsTouched();
    }
  }
}
```

### 3. Template exibindo erros de campo e de divergência (`cadastro-email.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="email">E-mail</label>
    <input id="email" type="email" formControlName="email" />

    <div *ngIf="emailControl.invalid && (emailControl.dirty || emailControl.touched)" style="color: #c00; margin-top: 4px;">
      <small *ngIf="emailControl.hasError('required')">E-mail é obrigatório.</small>
      <small *ngIf="emailControl.hasError('email')">Informe um e-mail válido.</small>
    </div>
  </div>

  <div style="margin-top: 12px;">
    <label for="confirmarEmail">Confirmar e-mail</label>
    <input id="confirmarEmail" type="email" formControlName="confirmarEmail" />

    <div *ngIf="confirmarEmailControl.invalid && (confirmarEmailControl.dirty || confirmarEmailControl.touched)" style="color: #c00; margin-top: 4px;">
      <small *ngIf="confirmarEmailControl.hasError('required')">A confirmação de e-mail é obrigatória.</small>
      <small *ngIf="confirmarEmailControl.hasError('email')">Informe um e-mail válido na confirmação.</small>
    </div>

    <div
      *ngIf="formulario.hasError('emailsDiferentes') && (confirmarEmailControl.dirty || confirmarEmailControl.touched)"
      style="color: #c00; margin-top: 4px;"
    >
      <small>O e-mail e a confirmação de e-mail devem ser iguais.</small>
    </div>
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <pre>{{ formulario.errors | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Onde fica o erro (`formulario.errors` vs. `control.errors`)**: quando a validação é aplicada ao `FormGroup`, o erro `emailsDiferentes` fica em `formulario.errors` (acessado via `formulario.hasError('emailsDiferentes')`), e não automaticamente dentro de `confirmarEmailControl.errors`.
- **Reavaliação automática ao digitar em qualquer campo**: como o validador pertence ao `FormGroup`, alterar `email` ou `confirmarEmail` dispara automaticamente a revalidação do grupo inteiro.
- **Normalização de caixa (`trim` / `toLowerCase`)**: se o backend tratar e-mails sem distinção de maiúsculas/minúsculas ou espaços acidentais, avalie normalizar os valores antes de comparar (`String(valorOrigem || '').trim().toLowerCase()`).

### Outros Exemplos de Validações

URL do gitHub monstrando outros exemplos de validações.

https://github.com/yuyang041060120/ng2-validation/blob/master/README.md

[Validações](/angular_v6/hands-on/110_formularios-reativo-validar-dois-campos/assets/validations.md)
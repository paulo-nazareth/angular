# Angular v6

## Aula 109 - Formulários Reativos: Validação Customizada (CEP)

No Angular 6, a validação customizada síncrona de um campo de CEP em um Formulário Reativo é feita por meio de uma função validadora (`ValidatorFn`) passada no array de validadores do `FormControl` (ex.: `cep: [null, [Validators.required, cepValidator]]`).

Como o usuário pode digitar o CEP com máscara (`70040-010`) ou apenas números (`70040010`), o validador normalmente remove caracteres não numéricos (`replace(/\D/g, '')`) e verifica se restam exatamente 8 dígitos (evitando também sequências triviais ou inválidas, se necessário).

### 1. Validador customizado de CEP (`cep.validator.ts`)

Separar a função em um arquivo próprio facilita o reuso em qualquer formulário do projeto legado:

```TypeScript
import { AbstractControl, ValidationErrors } from '@angular/forms';

export function cepValidator(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;

  // Permite campo vazio quando não há Validators.required;
  // se houver Validators.required, ele tratará o vazio separadamente.
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }

  const cepLimpo = String(valor).replace(/\D/g, '');
  const regexCep = /^[0-9]{8}$/;

  return regexCep.test(cepLimpo)
    ? null
    : { cepInvalido: { valorInformado: valor } };
}
```

### 2. Componente com formulário reativo usando `cepValidator` (`cep-validacao.component.ts`)

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { cepValidator } from './cep.validator';

@Component({
  selector: 'app-cep-validacao',
  templateUrl: './cep-validacao.component.html'
})
export class CepValidacaoComponent implements OnInit {

  formulario: FormGroup;

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      cep: [null, [Validators.required, cepValidator]],
      logradouro: [null, Validators.required]
    });
  }

  get cepControl() {
    return this.formulario.get('cep');
  }

  onSubmit() {
    if (this.formulario.valid) {
      const cepNormalizado = String(this.cepControl.value).replace(/\D/g, '');
      console.log('Dados válidos:', {
        ...this.formulario.value,
        cep: cepNormalizado
      });
    } else {
      this.cepControl.markAsTouched();
    }
  }
}
```

### 3. Template exibindo o erro de CEP inválido (`cep-validacao.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="cep">CEP</label>
    <input
      id="cep"
      type="text"
      formControlName="cep"
      placeholder="00000-000 ou 00000000"
      maxlength="9"
    />

    <div *ngIf="cepControl.invalid && (cepControl.dirty || cepControl.touched)" style="color: #c00; margin-top: 4px;">
      <small *ngIf="cepControl.hasError('required')" style="display: block;">
        O CEP é obrigatório.
      </small>
      <small *ngIf="cepControl.hasError('cepInvalido')" style="display: block;">
        CEP inválido. Informe 8 dígitos numéricos.
      </small>
    </div>
  </div>

  <div style="margin-top: 12px;">
    <label for="logradouro">Logradouro</label>
    <input id="logradouro" type="text" formControlName="logradouro" />
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <pre>{{ cepControl.errors | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Retorno `null` quando válido**: no Angular 6, um validador síncrono deve retornar `null` quando o valor passa na regra e um objeto (ex.: `{ cepInvalido: true }`) quando falha. Retornar false ou string quebra a detecção de erro do Angular.
- **Combinação com `Validators.required`**: ao deixar o validador customizado retornar `null` para valores vazios (`''` ou `null`), você evita mensagens duplicadas de "obrigatório" e "CEP inválido" quando o campo está em branco, deixando essa responsabilidade para o `Validators.required`.
- **Validação síncrona vs. validação assíncrona (`AsyncValidator`)**: `cepValidator` valida o formato do CEP instantaneamente no cliente. Se você quiser marcar o controle como inválido quando o ViaCEP retornar `{ erro: true }` (CEP inexistente), isso entra no campo de validação assíncrona ou no tratamento de resposta da consulta de CEP.
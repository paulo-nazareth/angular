# Angular v6

## Aula 112 - Formulários Reativos: Serviço de Mensagens de Erros

No Angular 6, centralizar as mensagens de erro de formulários reativos em um serviço com `providedIn: 'root'` evita repetir textos de validação e regras de exibição (`dirty || touched`, `hasError(...)`) espalhadas por vários templates `.html`.

Abaixo está uma abordagem limpa e reutilizável para o Angular 6 (TypeScript 2.7), cobrindo erros padrão (`required`, `email`, `pattern`, `minlength`, `maxlength`), erros de `FormGroup` (como `emailsDiferentes`) e erros customizados (`cepInvalido`, `minCheckboxes`, `emailJaExiste`).

### 1. Serviço de mensagens de erro (`form-error.service.ts`)

O serviço recebe uma chave de erro (`required`, `cepInvalido`, `emailsDiferentes`, etc.) e os dados associados (`errorValue`, como `{ requiredMin: 1 }` ou `true`), devolvendo a mensagem em português:

```TypeScript
import { Injectable } from '@angular/core';
import { ValidationErrors } from '@angular/forms';

export type MensagemErroFn = (erro: any) => string;

@Injectable({
  providedIn: 'root'
})
export class FormErrorService {

  private mensagensPadrao: { [chaveErro: string]: MensagemErroFn } = {
    required: () => 'Este campo é obrigatório.',
    requiredTrue: () => 'É necessário marcar esta opção para continuar.',
    email: () => 'Informe um endereço de e-mail válido.',
    minlength: (erro) =>
      `Informe pelo menos ${erro.requiredLength} caracteres (atual: ${erro.actualLength}).`,
    maxlength: (erro) =>
      `Informe no máximo ${erro.requiredLength} caracteres (atual: ${erro.actualLength}).`,
    pattern: () => 'O formato informado não é válido.',
    cepInvalido: () => 'CEP inválido. Informe 8 dígitos numéricos.',
    emailsDiferentes: () => 'O e-mail e a confirmação de e-mail devem ser iguais.',
    emailJaExiste: () => 'Este e-mail já está cadastrado.',
    minCheckboxes: (erro) =>
      `Selecione pelo menos ${erro.requiredMin} opção(ões).`,
    maxCheckboxes: (erro) =>
      `Selecione no máximo ${erro.requiredMax} opção(ões).`
  };

  getMensagemErro(chaveErro: string, dadosErro?: any, mensagensCustomizadas?: { [chaveErro: string]: MensagemErroFn }): string {
    if (mensagensCustomizadas && mensagensCustomizadas[chaveErro]) {
      return mensagensCustomizadas[chaveErro](dadosErro);
    }

    const fabricaMensagem = this.mensagensPadrao[chaveErro];
    if (fabricaMensagem) {
      return fabricaMensagem(dadosErro);
    }

    return 'Valor inválido.';
  }

  getPrimeiraMensagem(
    errors: ValidationErrors | null,
    mensagensCustomizadas?: { [chaveErro: string]: MensagemErroFn }
  ): string | null {
    if (!errors) {
      return null;
    }

    const chaves = Object.keys(errors);
    if (chaves.length === 0) {
      return null;
    }

    const primeiraChave = chaves[0];
    return this.getMensagemErro(primeiraChave, errors[primeiraChave], mensagensCustomizadas);
  }
}
```

### 2. Componente auxiliar ou método no componente (`cadastro-cliente.component.ts`)

Você pode injetar `FormErrorService` diretamente no componente e expor um método auxiliar simples para ler o erro do controle ou do `FormGroup`:

```TypeScript
import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { cepValidator } from './cep.validator';
import { camposIguaisValidator } from './confirmar-email.validator';
import { FormErrorService, MensagemErroFn } from './form-error.service';

@Component({
  selector: 'app-cadastro-cliente',
  templateUrl: './cadastro-cliente.component.html'
})
export class CadastroClienteComponent implements OnInit {

  formulario: FormGroup;

  // Mensagens específicas deste componente (opcional)
  mensagensCepCustom: { [chave: string]: MensagemErroFn } = {
    required: () => 'O CEP do endereço principal é obrigatório.'
  };

  constructor(
    private formBuilder: FormBuilder,
    private formErrorService: FormErrorService
  ) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group(
      {
        nome: [null, [Validators.required, Validators.minLength(3)]],
        cep: [null, [Validators.required, cepValidator]],
        email: [null, [Validators.required, Validators.email]],
        confirmarEmail: [null, [Validators.required, Validators.email]]
      },
      {
        validator: camposIguaisValidator('email', 'confirmarEmail', 'emailsDiferentes')
      }
    );
  }

  getErroControle(
    nomeControle: string,
    mensagensCustomizadas?: { [chave: string]: MensagemErroFn }
  ): string | null {
    const controle: AbstractControl = this.formulario.get(nomeControle);
    if (!controle || !controle.invalid || !(controle.dirty || controle.touched)) {
      return null;
    }
    return this.formErrorService.getPrimeiraMensagem(controle.errors, mensagensCustomizadas);
  }

  getErroFormulario(
    chaveErro: string,
    controlesReferencia: string[] = [],
    mensagensCustomizadas?: { [chave: string]: MensagemErroFn }
  ): string | null {
    if (!this.formulario.hasError(chaveErro)) {
      return null;
    }

    const algumInteragido = controlesReferencia.some(nome => {
      const ctrl = this.formulario.get(nome);
      return ctrl && (ctrl.dirty || ctrl.touched);
    });

    if (controlesReferencia.length > 0 && !algumInteragido) {
      return null;
    }

    return this.formErrorService.getMensagemErro(
      chaveErro,
      this.formulario.getError(chaveErro),
      mensagensCustomizadas
    );
  }

  onSubmit() {
    if (this.formulario.valid) {
      console.log('Formulário válido:', this.formulario.value);
    } else {
      this.marcarTodosComoTouched(this.formulario);
    }
  }

  private marcarTodosComoTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(campo => {
      const controle = formGroup.get(campo);
      controle.markAsTouched({ onlySelf: true });
    });
  }
}
```

### 3. Template limpo usando o serviço (`cadastro-cliente.component.html`)

No template, em vez de empilhar vários `*ngIf="...hasError(...)"`, você exibe a mensagem resolvida pelo serviço:

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="nome">Nome</label>
    <input id="nome" type="text" formControlName="nome" />
    <small *ngIf="getErroControle('nome')" style="color: #c00; display: block; margin-top: 4px;">
      {{ getErroControle('nome') }}
    </small>
  </div>

  <div style="margin-top: 12px;">
    <label for="cep">CEP</label>
    <input id="cep" type="text" formControlName="cep" />
    <small *ngIf="getErroControle('cep', mensagensCepCustom)" style="color: #c00; display: block; margin-top: 4px;">
      {{ getErroControle('cep', mensagensCepCustom) }}
    </small>
  </div>

  <div style="margin-top: 12px;">
    <label for="email">E-mail</label>
    <input id="email" type="email" formControlName="email" />
    <small *ngIf="getErroControle('email')" style="color: #c00; display: block; margin-top: 4px;">
      {{ getErroControle('email') }}
    </small>
  </div>

  <div style="margin-top: 12px;">
    <label for="confirmarEmail">Confirmar e-mail</label>
    <input id="confirmarEmail" type="email" formControlName="confirmarEmail" />
    <small *ngIf="getErroControle('confirmarEmail')" style="color: #c00; display: block; margin-top: 4px;">
      {{ getErroControle('confirmarEmail') }}
    </small>
    <small
      *ngIf="getErroFormulario('emailsDiferentes', ['email', 'confirmarEmail'])"
      style="color: #c00; display: block; margin-top: 4px;"
    >
      {{ getErroFormulario('emailsDiferentes', ['email', 'confirmarEmail']) }}
    </small>
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid || formulario.pending">Salvar</button>
  </div>
</form>
```

### Pontos de atenção no Angular 6

- **Evitar chamadas repetidas no template**: métodos chamados diretamente na interpolação (`{{ getErroControle('nome') }}`) são reavaliados a cada ciclo de detecção de mudanças do Angular. Em formulários pequenos/médios isso é tranquilo, mas em telas grandes ou com `OnPush`, um componente filho (ex.: `<app-campo-erro [controle]="..."></app-campo-erro>`) ou pipe puro evita recalcular a cada change detection.
- **Prioridade entre mensagens**: quando um campo tem mais de um erro ao mesmo tempo (ex.: `required` e `cepInvalido`), `Object.keys(errors)[0]` segue a ordem em que os erros foram adicionados ao objeto `errors`.


## Prática

Colocando em prática o conteúdo apresentado em aula, será criado o componente ErrorMsgComponent

```bash
# Criar o componente ErrorMsgComponent
ng g c shared/error-msg
```
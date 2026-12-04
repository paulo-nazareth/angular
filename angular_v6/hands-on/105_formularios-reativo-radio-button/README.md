# Angular v6

## Aula 105 - Formulários Reativos: Radio Button (Botão do tipo Rádio)

No Angular 6, trabalhar com botões de rádio (`<input type="radio">`) em um Formulário **Reativo** consiste em associar todos os inputs do mesmo grupo ao mesmo `formControlName` e definir valores distintos em `[value]` (para primitivos, como `'s'`/`'n'` ou `true`/`false`) ou `[ngValue]` (quando o valor for um objeto).

Abaixo está um exemplo completo para o campo "Deseja receber newsletters?".

### 1. Componente com formulário reativo (`newsletter-form.component.ts`)

Definimos o controle newsletter no `FormGroup` (por exemplo, iniciando com `'n'` para "Não", ou `null` para obrigar a escolha com `Validators.required`):

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-newsletter-form',
  templateUrl: './newsletter-form.component.html'
})
export class NewsletterFormComponent implements OnInit {

  formulario: FormGroup;

  opcoesNewsletter = [
    { valor: 's', descricao: 'Sim' },
    { valor: 'n', descricao: 'Não' }
  ];

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      email: [null, [Validators.required, Validators.email]],
      newsletter: ['n', Validators.required]
    });
  }

  onSubmit() {
    if (this.formulario.valid) {
      console.log('Dados enviados:', this.formulario.value);
    }
  }
}
```

### 2. Template com radio buttons reativos (`newsletter-form.component.html`)

Todos os `<input type="radio">` compartilham o mesmo `formControlName="newsletter"` e recebem `[value]="opcao.valor"` (ou `[value]="'s'"` e `[value]="'n'"` diretamente):

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="email">E-mail</label>
    <input id="email" type="email" formControlName="email" />
  </div>

  <fieldset style="margin-top: 12px;">
    <legend>Deseja receber newsletters?</legend>

    <label *ngFor="let opcao of opcoesNewsletter" style="margin-right: 16px;">
      <input
        type="radio"
        name="newsletter"
        formControlName="newsletter"
        [value]="opcao.valor"
      />
      {{ opcao.descricao }}
    </label>
  </fieldset>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <p>Valor selecionado: <strong>{{ formulario.get('newsletter').value }}</strong></p>
</form>
```
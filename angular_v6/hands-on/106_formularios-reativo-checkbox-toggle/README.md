# Angular v6

## Aula 106 - Formulários Reativos: Checkbox Toggle

No Angular 6, um checkbox único de aceite (ex.: "Aceito os termos e condições") em um Formulário Reativo vincula-se a um `FormControl` booleano (`true` / `false`) por meio do `formControlName`.

Quando o termo é obrigatório, o validador padrão para o usuário marcar a caixa é `Validators.requiredTrue` (e não apenas `Validators.required`, pois `Validators.required` considera `false` válido por existir um valor booleano preenchido).

### 1. Componente com termo de aceite (`termo-aceite-form.component.ts`)

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-termo-aceite-form',
  templateUrl: './termo-aceite-form.component.html'
})
export class TermoAceiteFormComponent implements OnInit {

  formulario: FormGroup;

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      nome: [null, Validators.required],
      aceitouTermos: [false, Validators.requiredTrue]
    });
  }

  onSubmit() {
    if (this.formulario.valid) {
      console.log('Formulário enviado:', this.formulario.value);
    }
  }
}
```

### 2. Template com checkbox reativo (`termo-aceite-form.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="nome">Nome completo</label>
    <input id="nome" type="text" formControlName="nome" />
  </div>

  <div style="margin-top: 12px;">
    <label>
      <input type="checkbox" formControlName="aceitouTermos" />
      Li e aceito os termos de uso e política de privacidade
    </label>
  </div>

  <small
    *ngIf="formulario.get('aceitouTermos').hasError('requiredTrue') && formulario.get('aceitouTermos').touched"
    style="color: #c00; display: block; margin-top: 4px;"
  >
    É necessário aceitar os termos para continuar.
  </small>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Cadastrar</button>
  </div>

  <p>Aceite marcado: <strong>{{ formulario.get('aceitouTermos').value }}</strong></p>
</form>
```

### Pontos de atenção no Angular 6

- `Validators.requiredTrue` **vs.** `Validators.required`: use `Validators.requiredTrue` sempre que o checkbox precisar estar marcado (`true`) para o formulário ser válido. Se o aceite for opcional (ex.: receber novidades), omita o validador e inicie o controle com `false`.
- **Marcando ou desmarcando via código**: `this.formulario.patchValue({ aceitouTermos: true })` marca a caixa no template e atualiza o estado de validação imediatamente.
- **Submissão com teclado e acessibilidade**: envolver o `<input type="checkbox">` dentro de `<label>` associa o clique no texto ao controle e facilita o uso por teclado e leitores de tela.
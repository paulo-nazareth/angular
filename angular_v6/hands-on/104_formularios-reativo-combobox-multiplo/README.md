# Angular v6

## Aula 104 - Formulários Reativos: Combobox Múltiplo (Select Multiple)

No Angular 6, um `<select multiple>` em um formulário reativo funciona de forma semelhante ao select simples, mas o valor do `FormControl` passa a ser um **array** contendo os itens selecionados (`string[]`, `number[]` ou `Objeto[]`).

Além de `formControlName` e `[ngValue]`, vale considerar `[compareWith]` quando você trabalha com objetos e quer pré-selecionar itens via `setValue` ou `patchValue`.

### 1. Interface ou tipo dos itens (`habilidade.ts`)

```TypeScript
export interface Habilidade {
  id: number;
  nome: string;
}
```

### 2. Componente com `<select multiple>` (`habilidades-form.component.ts`)

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Habilidade } from './habilidade';

@Component({
  selector: 'app-habilidades-form',
  templateUrl: './habilidades-form.component.html'
})
export class HabilidadesFormComponent implements OnInit {

  formulario: FormGroup;

  habilidades: Habilidade[] = [
    { id: 1, nome: 'TypeScript' },
    { id: 2, nome: 'RxJS' },
    { id: 3, nome: 'Angular CLI' },
    { id: 4, nome: 'HTML5 & CSS3' },
    { id: 5, nome: 'Testes Unitários' }
  ];

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      habilidades: [[], Validators.required]
    });
  }

  preSelecionarHabilidades() {
    // Novas instâncias com os mesmos IDs para testar o compareWith
    const selecionadas: Habilidade[] = [
      { id: 1, nome: 'TypeScript' },
      { id: 3, nome: 'Angular CLI' }
    ];

    this.formulario.patchValue({
      habilidades: selecionadas
    });
  }

  limparSelecao() {
    this.formulario.patchValue({
      habilidades: []
    });
  }

  compararHabilidades(h1: Habilidade, h2: Habilidade): boolean {
    return h1 && h2 ? h1.id === h2.id : h1 === h2;
  }

  onSubmit() {
    console.log('Valor selecionado:', this.formulario.value);
  }
}
```

### 3. Template com `multiple`, `ngValue` e `compareWith` (`habilidades-form.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="habilidades">Habilidades (segure Ctrl/Cmd para selecionar várias)</label>
    <select
      id="habilidades"
      multiple
      size="5"
      formControlName="habilidades"
      [compareWith]="compararHabilidades"
    >
      <option *ngFor="let habilidade of habilidades" [ngValue]="habilidade">
        {{ habilidade.nome }}
      </option>
    </select>
  </div>

  <div style="margin-top: 12px;">
    <button type="button" (click)="preSelecionarHabilidades()">Pré-selecionar TypeScript e Angular CLI</button>
    <button type="button" (click)="limparSelecao()">Limpar</button>
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <pre>{{ formulario.get('habilidades').value | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Valor inicial do controle**: inicie o controle com `[]` (array vazio) em vez de `null` se quiser trabalhar sempre com arrays no código sem checar nulidade a todo momento.
- **Seleção por ID vs. objeto completo**: use `[ngValue]="habilidade"` quando precisar do objeto inteiro no formulário, ou `[ngValue]="habilidade.id"` quando quiser armazenar apenas um array de IDs (ex.: `[1, 3]`).
- **`Validators.required` em array**: no Angular, Validators.required considera um array vazio [] como inválido (invalid = true), o que ajuda a exigir ao menos uma seleção antes de enviar.

Alternativa de UX: <select multiple> nativo depende de teclas modificadoras (Ctrl/Cmd/Shift) e pode ser pouco intuitivo em alguns navegadores ou telas sensíveis ao toque; se a seleção múltipla for frequente, um conjunto de checkboxes com FormArray costuma oferecer usabilidade melhor.
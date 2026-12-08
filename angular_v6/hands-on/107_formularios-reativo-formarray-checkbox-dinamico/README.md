# Angular v6

## Aula 107 - Formulários Reativos: FormArray: Checkboxes Dinâmicos

No Angular 6, quando você tem uma lista dinâmica de checkboxes (por exemplo, permissões, áreas de interesse ou frameworks) e precisa que o valor final do formulário seja um array apenas com os itens selecionados (ex.: `['Angular', 'RxJS']` ou `[1, 3]`), a abordagem padrão em Formulários Reativos é usar um `FormArray` composto por `FormControls` booleanos (`true` / `false`), e então transformar esse array de booleanos no momento do envio (`onSubmit`).

### 1. Componente com FormArray e checkboxes (frameworks-form.component.ts)

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ValidatorFn } from '@angular/forms';

export interface FrameworkItem {
  id: number;
  nome: string;
}

@Component({
  selector: 'app-frameworks-form',
  templateUrl: './frameworks-form.component.html'
})
export class FrameworksFormComponent implements OnInit {

  formulario: FormGroup;

  frameworks: FrameworkItem[] = [
    { id: 1, nome: 'Angular' },
    { id: 2, nome: 'RxJS' },
    { id: 3, nome: 'TypeScript' },
    { id: 4, nome: 'Node.js' }
  ];

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      frameworks: this.buildFrameworksControls(this.frameworks, [1]) // Ex.: pré-marca id 1
    });
  }

  get frameworksFormArray(): FormArray {
    return this.formulario.get('frameworks') as FormArray;
  }

  private buildFrameworksControls(itens: FrameworkItem[], selecionadosIds: number[] = []): FormArray {
    const controls = itens.map(item =>
      new FormControl(selecionadosIds.indexOf(item.id) !== -1)
    );
    return this.formBuilder.array(controls, this.minimoSelecionado(1));
  }

  // Validador customizado para FormArray: exige ao menos N checkboxes marcados
  private minimoSelecionado(min: number): ValidatorFn {
    return (formArray: FormArray) => {
      const totalMarcados = formArray.controls
        .map(control => control.value)
        .filter(checked => checked === true)
        .length;

      return totalMarcados >= min ? null : { minimoObrigatorio: { requiredMin: min, atual: totalMarcados } };
    };
  }

  onSubmit() {
    const valoresSelecionados = this.formulario.value.frameworks
      .map((checked: boolean, index: number) => checked ? this.frameworks[index].nome : null)
      .filter((item: string | null) => item !== null);

    // Se preferir o array de objetos ou IDs, basta mapear:
    // const idsSelecionados = this.formulario.value.frameworks
    //   .map((checked: boolean, index: number) => checked ? this.frameworks[index].id : null)
    //   .filter((id: number | null) => id !== null);

    const payload = {
      frameworks: valoresSelecionados
    };

    console.log('Payload final:', payload);
  }
}
```

### 2. Template com `formArrayName` e checkboxes (`frameworks-form.component.html`)

No template, associamos o contêiner ao `formArrayName="frameworks"` e cada checkbox ao seu índice `[formControlName]="i"` dentro do `FormArray`:

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <fieldset>
    <legend>Selecione as tecnologias utilizadas</legend>

    <div formArrayName="frameworks">
      <div *ngFor="let control of frameworksFormArray.controls; let i = index" style="margin-bottom: 6px;">
        <label>
          <input type="checkbox" [formControlName]="i" />
          {{ frameworks[i].nome }}
        </label>
      </div>
    </div>
  </fieldset>

  <small
    *ngIf="frameworksFormArray.hasError('minimoObrigatorio') && frameworksFormArray.touched"
    style="color: #c00; display: block; margin-top: 6px;"
  >
    Selecione pelo menos 1 tecnologia.
  </small>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <pre>{{ formulario.value | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Compatibilidade de Array no TypeScript do Angular 6**: evite depender de `Array.prototype.includes` sem `lib` adequada ou com alvos antigos; `indexOf(...) !== -1` e `filter(...)` funcionam de forma previsível em qualquer configuração do TypeScript 2.7.
- **Por que mapear no `onSubmit()`**: cada `FormControl` dentro do `FormArray` guarda um booleano (`true` ou `false`) para refletir o estado visual do checkbox. Transformar os índices marcados no `onSubmit()` (ou via `valueChanges`) mantém o formulário reativo limpo e entrega o formato exato esperado pela API.
- **Listas vindas de API/serviço**: se os checkboxes vierem de um `Observable` (ex.: `getFrameworks()`), monte o `FormArray` assim que os dados chegarem no componente antes de renderizar o formulário.
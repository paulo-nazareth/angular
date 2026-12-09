# Angular v6

## Aula 108 - Formulários Reativos: Validação Customizada (FormArray Checkboxes)

No Angular 6, a validação customizada de um `FormArray` de checkboxes é feita passando uma função validadora (`ValidatorFn`) para o `FormBuilder.array(controls, validatorFn)` ou `new FormArray(controls, validatorFn)`.

Como cada `FormControl` dentro do `FormArray` armazena um booleano (`true` ou `false`), a validação normalmente conta quantos controles estão com `value === true` e retorna um objeto de erro (ex.: `{ minimoObrigatorio: ... }`) quando a regra não é atendida, ou `null` quando o array é válido.

### 1. Validador reutilizável para `FormArray` de checkboxes (`checkbox-array.validators.ts`)

Separar a validação em uma função pura facilita o reuso em outros formulários e mantém o componente limpo. No TypeScript 2.7 (usado no Angular 6), tipamos o parâmetro como `AbstractControl` e fazemos a verificação segura:

```TypeScript
import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

export function minCheckboxesSelecionados(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const formArray = control as FormArray;

    if (!formArray || !Array.isArray(formArray.controls)) {
      return null;
    }

    const totalMarcados = formArray.controls
      .filter(item => item.value === true)
      .length;

    return totalMarcados >= min
      ? null
      : {
          minCheckboxes: {
            requiredMin: min,
            selectedCount: totalMarcados
          }
        };
  };
}

export function maxCheckboxesSelecionados(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const formArray = control as FormArray;

    if (!formArray || !Array.isArray(formArray.controls)) {
      return null;
    }

    const totalMarcados = formArray.controls
      .filter(item => item.value === true)
      .length;

    return totalMarcados <= max
      ? null
      : {
          maxCheckboxes: {
            requiredMax: max,
            selectedCount: totalMarcados
          }
        };
  };
}
```

### 2. Componente aplicando a validação no `FormArray` (`permissoes-form.component.ts`)

Você pode combinar mais de um validador no `FormArray` passando um array de `ValidatorFn` (ex.: exigir no mínimo 1 e no máximo 3 permissões):

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { maxCheckboxesSelecionados, minCheckboxesSelecionados } from './checkbox-array.validators';

export interface Permissao {
  id: string;
  descricao: string;
}

@Component({
  selector: 'app-permissoes-form',
  templateUrl: './permissoes-form.component.html'
})
export class PermissoesFormComponent implements OnInit {

  formulario: FormGroup;

  permissoes: Permissao[] = [
    { id: 'READ', descricao: 'Leitura de registros' },
    { id: 'CREATE', descricao: 'Criação de registros' },
    { id: 'UPDATE', descricao: 'Edição de registros' },
    { id: 'DELETE', descricao: 'Exclusão de registros' },
    { id: 'EXPORT', descricao: 'Exportação de relatórios' }
  ];

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      nomePerfil: [null, Validators.required],
      permissoes: this.criarControlesPermissoes(this.permissoes)
    });
  }

  get permissoesFormArray(): FormArray {
    return this.formulario.get('permissoes') as FormArray;
  }

  private criarControlesPermissoes(itens: Permissao[]): FormArray {
    const controls = itens.map(() => new FormControl(false));

    return this.formBuilder.array(controls, [
      minCheckboxesSelecionados(1),
      maxCheckboxesSelecionados(3)
    ]);
  }

  marcarTodosComoTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(campo => {
      const controle = formGroup.get(campo);
      controle.markAsTouched({ onlySelf: true });

      if (controle instanceof FormArray) {
        controle.controls.forEach(item => item.markAsTouched({ onlySelf: true }));
      }
    });
  }

  onSubmit() {
    if (this.formulario.valid) {
      const selecionadas = this.permissoes
        .filter((_, index) => this.permissoesFormArray.at(index).value === true)
        .map(item => item.id);

      console.log('Perfil salvo:', {
        nomePerfil: this.formulario.value.nomePerfil,
        permissoes: selecionadas
      });
    } else {
      this.marcarTodosComoTouched(this.formulario);
    }
  }
}
```

### 3. Template exibindo os erros de validação (`permissoes-form.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="nomePerfil">Nome do perfil</label>
    <input id="nomePerfil" type="text" formControlName="nomePerfil" />
  </div>

  <fieldset style="margin-top: 12px;">
    <legend>Permissões (mínimo 1 e máximo 3)</legend>

    <div formArrayName="permissoes">
      <div *ngFor="let control of permissoesFormArray.controls; let i = index" style="margin-bottom: 6px;">
        <label>
          <input type="checkbox" [formControlName]="i" />
          {{ permissoes[i].descricao }}
        </label>
      </div>
    </div>
  </fieldset>

  <div *ngIf="permissoesFormArray.dirty || permissoesFormArray.touched" style="color: #c00; margin-top: 6px;">
    <small *ngIf="permissoesFormArray.hasError('minCheckboxes')" style="display: block;">
      Selecione pelo menos {{ permissoesFormArray.getError('minCheckboxes').requiredMin }} permissão(ões).
    </small>

    <small *ngIf="permissoesFormArray.hasError('maxCheckboxes')" style="display: block;">
      Selecione no máximo {{ permissoesFormArray.getError('maxCheckboxes').requiredMax }} permissões.
    </small>
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar Perfil</button>
  </div>

  <pre>{{ permissoesFormArray.errors | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Exibir erro com `dirty` ou `touched`**: ao clicar em um checkbox, o `FormControl` filho muda, e o `FormArray` passa a refletir o novo estado (`dirty` / `invalid`), mas o `touched` do `FormArray` pode continuar   até que o usuário saia do campo ou que você marque no `onSubmit()`. Usar `dirty || touched` torna o feedback visual mais responsivo durante a seleção.
- **Comportamento de `control.value` no `FormArray`**: no Angular 6, `formArray.value` retorna um array com os valores de cada `FormControl` interno (ex.: `[true, false, false, false, false]`). Por isso, inspecionar `control.value === true` sobre `formArray.controls` é a forma mais clara e previsível de contar os itens marcados.
- **Validação cruzada entre campos**: se a obrigatoriedade do `FormArray` depender de outro campo do formulário (ex.: exigir permissão apenas quando `nomePerfil` for preenchido), aplique a validação no `FormGroup` pai em vez de apenas no FormArray.
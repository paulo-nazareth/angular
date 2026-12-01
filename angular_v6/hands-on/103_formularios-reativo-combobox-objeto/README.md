# Angular v6

## Aula 103 - Formulários Reativos: Combobox com Objeto (ngValue e compareWith)

No Angular 6, quando um `<select>` em um formulário reativo trabalha com objetos inteiros (`[ngValue]="cargo"`), surgem dois pontos essenciais:

- `[ngValue]="cargo"`: armazena o objeto `Cargo` completo (e não apenas um `id` ou `string`) no valor do `FormControl`.
- `[compareWith]="compararCargos"`: permite que o Angular compare dois objetos de cargo (por exemplo, ao pré-preencher o formulário com `setValue` ou `patchValue` usando um objeto vindo de uma API ou de uma instância diferente) e marque a `<option>` correta como selecionada, mesmo quando as referências em memória são distintas.

### 1. Interface do cargo (`cargo.ts`)

```TypeScript
export interface Cargo {
  id: number;
  nome: string;
  nivel: string;
}
```

### 2. Componente com formulário reativo e 5 cargos (`cargo-form.component.ts`)

O exemplo abaixo define um conjunto com 5 cargos aleatórios, configura o `FormControl (cargo: [null])` e implementa o método `compararCargos`. Inclui também um exemplo de como setar um cargo inicial via `patchValue` para testar a comparação por referência vs. `compareWith`.

```TypeScript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Cargo } from './cargo';

@Component({
  selector: 'app-cargo-form',
  templateUrl: './cargo-form.component.html'
})
export class CargoFormComponent implements OnInit {

  formulario: FormGroup;

  cargos: Cargo[] = [
    { id: 101, nome: 'Analista de Suporte', nivel: 'Pleno' },
    { id: 204, nome: 'Engenheiro de Dados', nivel: 'Sênior' },
    { id: 309, nome: 'Product Owner', nivel: 'Especialista' },
    { id: 412, nome: 'Arquiteto de Soluções', nivel: 'Sênior' },
    { id: 518, nome: 'Especialista em QA', nivel: 'Pleno' }
  ];

  constructor(private formBuilder: FormBuilder) {}

  ngOnInit() {
    this.formulario = this.formBuilder.group({
      cargo: [null]
    });
  }

  // Sem compareWith, passar um novo objeto com mesmo id/nome não selecionaria a option
  setarCargoExistente() {
    const cargoSelecionado: Cargo = {
      id: 204,
      nome: 'Engenheiro de Dados',
      nivel: 'Sênior'
    };

    this.formulario.patchValue({
      cargo: cargoSelecionado
    });
  }

  limparCargo() {
    this.formulario.patchValue({
      cargo: null
    });
  }

  compararCargos(c1: Cargo, c2: Cargo): boolean {
    return c1 && c2 ? c1.id === c2.id : c1 === c2;
  }

  onSubmit() {
    console.log('Valor do formulário:', this.formulario.value);
  }
}
```

### 3. Template com ngValue e compareWith (`cargo-form.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="cargo">Cargo</label>
    <select id="cargo" formControlName="cargo" [compareWith]="compararCargos">
      <option [ngValue]="null">Selecione um cargo</option>
      <option *ngFor="let cargo of cargos" [ngValue]="cargo">
        {{ cargo.nome }} ({{ cargo.nivel }})
      </option>
    </select>
  </div>

  <div style="margin-top: 12px;">
    <button type="button" (click)="setarCargoExistente()">Selecionar Engenheiro de Dados</button>
    <button type="button" (click)="limparCargo()">Limpar</button>
    <button type="submit">Salvar</button>
  </div>

  <pre>{{ formulario.get('cargo').value | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6

- **Referência da função em `[compareWith]`**: passe a referência do método (`[compareWith]="compararCargos"`) sem parênteses. No Angular 6, o `SelectControlValueAccessor` chama essa função passando (`optionValue`, `controlValue`).
- **Tratamento de `null` ou `undefined`**: sempre proteja a comparação (`c1 && c2 ? c1.id === c2.id : c1 === c2`) para que a opção padrão `[ngValue]="null"` continue funcionando ao resetar ou iniciar o formulário vazio.
- **`ngValue` vs. `value`**: usar `[value]="cargo"` em vez de `[ngValue]="cargo"` converte o valor para string (`"[object Object]"`), perdendo o objeto tipado.
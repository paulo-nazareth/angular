# Angular v6

## Aula 113 - Formulários Reativos: Reagindo à Mudanças Reativamente

No Angular 6, reagir a mudanças de forma reativa em um Formulário Reativo significa assinar o `Observable` `valueChanges` (ou `statusChanges`) de um `FormControl`, `FormGroup` ou `FormArray` utilizando operadores do RxJS 6 (`rxjs/operators`), como `debounceTime`, `distinctUntilChanged`, `switchMap`, `tap` e `filter`.

Esse padrão é o mais indicado para cenários encadeados, como carregar cidades ao alterar o estado (`estado -> cidades`), buscar CEP automaticamente ao digitar ou habilitar/desabilitar campos conforme outro valor muda.

### 1. Serviço de exemplo com estados e cidades (`localidade.service.ts`)

```TypeScript
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';

export interface Estado {
  sigla: string;
  nome: string;
}

export interface Cidade {
  id: number;
  nome: string;
  siglaEstado: string;
}

@Injectable({
  providedIn: 'root'
})
export class LocalidadeService {

  private estados$: Observable<Estado[]>;

  constructor(private http: HttpClient) {}

  getEstados(): Observable<Estado[]> {
    if (!this.estados$) {
      this.estados$ = this.http
        .get<Estado[]>('assets/dados/estadosbr.json')
        .pipe(shareReplay(1));
    }
    return this.estados$;
  }

  getCidadesPorEstado(siglaEstado: string): Observable<Cidade[]> {
    if (!siglaEstado) {
      return of([]);
    }

    // Exemplo real com HttpClient:
    // const params = new HttpParams().set('uf', siglaEstado);
    // return this.http.get<Cidade[]>('/api/cidades', { params });

    const baseCidades: Cidade[] = [
      { id: 1, nome: 'Brasília', siglaEstado: 'DF' },
      { id: 2, nome: 'Taguatinga', siglaEstado: 'DF' },
      { id: 3, nome: 'São Paulo', siglaEstado: 'SP' },
      { id: 4, nome: 'Campinas', siglaEstado: 'SP' },
      { id: 5, nome: 'Belo Horizonte', siglaEstado: 'MG' }
    ];

    return of(baseCidades).pipe(
      map(cidades => cidades.filter(c => c.siglaEstado === siglaEstado))
    );
  }
}
```

### 2. Componente reagindo a valueChanges com RxJS 6 (`endereco-reativo.component.ts`)

No exemplo abaixo, o controle `estado` dispara o carregamento das cidades via `switchMap` sempre que muda, limpa a `cidade` anterior e habilita ou desabilita o controle `cidade` conforme a seleção:

```TypeScript
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Observable, of, Subject } from 'rxjs';
import { distinctUntilChanged, shareReplay, switchMap, takeUntil, tap } from 'rxjs/operators';
import { Cidade, Estado, LocalidadeService } from './localidade.service';

@Component({
  selector: 'app-endereco-reativo',
  templateUrl: './endereco-reativo.component.html'
})
export class EnderecoReativoComponent implements OnInit, OnDestroy {

  formulario: FormGroup;
  estados$: Observable<Estado[]>;
  cidades$: Observable<Cidade[]>;

  private destroy$ = new Subject<void>();

  constructor(
    private formBuilder: FormBuilder,
    private localidadeService: LocalidadeService
  ) {}

  ngOnInit() {
    this.estados$ = this.localidadeService.getEstados();

    this.formulario = this.formBuilder.group({
      estado: [null, Validators.required],
      cidade: [{ value: null, disabled: true }, Validators.required]
    });

    const estadoControl = this.formulario.get('estado');
    const cidadeControl = this.formulario.get('cidade');

    this.cidades$ = estadoControl.valueChanges.pipe(
      distinctUntilChanged(),
      tap((siglaEstado: string | null) => {
        cidadeControl.reset(null);
        if (siglaEstado) {
          cidadeControl.enable({ emitEvent: false });
        } else {
          cidadeControl.disable({ emitEvent: false });
        }
      }),
      switchMap((siglaEstado: string | null) =>
        siglaEstado ? this.localidadeService.getCidadesPorEstado(siglaEstado) : of([])
      ),
      shareReplay(1),
      takeUntil(this.destroy$)
    );
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit() {
    if (this.formulario.valid) {
      // getRawValue() inclui campos desabilitados caso algum exista
      console.log('Dados enviados:', this.formulario.getRawValue());
    }
  }
}
```

### 3. Template consumindo `estados$` e `cidades$` com async (`endereco-reativo.component.html`)

```HTML
<form [formGroup]="formulario" (ngSubmit)="onSubmit()">
  <div>
    <label for="estado">Estado</label>
    <select id="estado" formControlName="estado">
      <option [ngValue]="null">Selecione um estado</option>
      <option *ngFor="let estado of estados$ | async" [ngValue]="estado.sigla">
        {{ estado.nome }}
      </option>
    </select>
  </div>

  <div style="margin-top: 12px;">
    <label for="cidade">Cidade</label>
    <select id="cidade" formControlName="cidade">
      <option [ngValue]="null">Selecione uma cidade</option>
      <option *ngFor="let cidade of cidades$ | async" [ngValue]="cidade.id">
        {{ cidade.nome }}
      </option>
    </select>
  </div>

  <div style="margin-top: 12px;">
    <button type="submit" [disabled]="formulario.invalid">Salvar</button>
  </div>

  <pre>{{ formulario.value | json }}</pre>
</form>
```

### Pontos de atenção no Angular 6 + RxJS 6

- **`switchMap` cancela chamadas anteriores**: se o usuário troca de `'SP'` para `'DF'` antes da resposta de `'SP'` retornar, o `switchMap` descarta a requisição anterior e evita exibir cidades do estado errado (race condition).
- **`{ emitEvent: false }` ao alterar estado de controles**: chamar `cidadeControl.enable()` ou `cidadeControl.reset()` sem `{ emitEvent: false }` pode disparar eventos extras em listeners conectados à própria `cidade`. Usar `{ emitEvent: false }` mantém o fluxo previsível.
- **Limpeza de assinaturas com `takeUntil`**: quando o fluxo reativo é consumido por `async` no template ou assinado manualmente no componente, combinar `takeUntil(this.destroy$)` no `ngOnDestroy()` evita vazamentos de memória.
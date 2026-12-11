import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { distinctUntilChanged, map, switchMap, tap } from 'rxjs/operators';
import { DropdownService } from 'app/shared/services/dropdown.service';
import { EstadoBr } from 'app/shared/models/estado-br';
import { ConsultaCepService } from '../shared/services/consulta-cep.service';
import { empty, Observable } from 'rxjs';
import { FormValidations } from '../shared/form-validation';
import { VerificaEmailService } from './services/verifica-email.service';

@Component({
  selector: 'app-data-form',
  templateUrl: './data-form.component.html',
  styleUrls: ['./data-form.component.css']
})
export class DataFormComponent implements OnInit {

  formulario: FormGroup;

  // estados: EstadoBr[];
  estados: Observable<EstadoBr[]>;
  cargos: any[];
  tecnologias: any[];
  newsletterOp: any[];
  frameworks: any[] = ['Angular', 'React', 'Vue', 'Sencha'];
  
  constructor(
    private formBuilder: FormBuilder,
    // private http: Http, (Deprecate)
    private http: HttpClient,
    private dropdowService: DropdownService,
    private cepService: ConsultaCepService,
    private verificaEmailService: VerificaEmailService
  ) { }

  ngOnInit() {
    /* Criado para validação */
    // this.verificaEmailService.verificarEmail('email@email.com').subscribe();
    
    // this.dropdowService.getEstadosBr().subscribe(dados => { this.estados = dados; });
    this.estados = this.dropdowService.getEstadosBr();

    this.cargos = this.dropdowService.getCargos();

    this.tecnologias = this.dropdowService.getTecnologias();

    this.newsletterOp = this.dropdowService.getNewsletter();
      
    this.formulario = this.formBuilder.group({
      // nome: [ null, [ Validators.required, Validators.minLength(3), Validators.maxLength(200) ] ],
      nome: [ null, [ Validators.required, Validators.minLength(3), Validators.maxLength(30) ] ],
      email: [ null, [ Validators.required, Validators.email ], [ this.validarEmail.bind(this) ] ], // Na versão 2, não possui o Validators.email, por isto a validação foi realizada através de uma expressão regular (pattern)
      confirmarEmail: [ null, [ FormValidations.equalsTo('email'), Validators.required ]], 
      endereco: this.formBuilder.group({
        cep: [ null, [ Validators.required, FormValidations.cepValidator ]],
        rua: [ null, Validators.required ],
        numero: [ null, Validators.required ],
        complemento: [ null ],
        bairro: [ null, Validators.required ],
        cidade: [ null, Validators.required ],
        estado: [ null, Validators.required ]
      }),
      cargo: [ null ],
      tecnologias: [ null ],
      newsletter: [ 's' ],
      termos: [ null, Validators.requiredTrue /*Validators.pattern('true')*/ ],
      frameworks: this.buildFrameworks()
    });

    // this.formulario.get('endereco.cep').valueChanges
    //       .subscribe(value => console.log('Valor do CEP: ', value));

    // this.formulario.get('endereco.cep').statusChanges
    //       .pipe(
    //         distinctUntilChanged(),
    //         tap(value => console.log('Valor do CEP: ', value))
    //       )
    //       .subscribe(status => {
    //         this.cepService.consultaCEP(this.formulario.get('endereco.cep').value)
    //               .subscribe(dados => this.popularDadosForm(dados));
    //       });

    /* Substituir o onBlur consultarCEP() */
    this.formulario.get('endereco.cep').statusChanges
          .pipe(
            distinctUntilChanged(),
            tap(value => console.log('Valor do CEP: ', value)),
            switchMap(
              status => status === 'VALID' ? this.cepService.consultaCEP(this.formulario.get('endereco.cep').value) : empty()
            )
          )
          .subscribe(dados => dados ? this.popularDadosForm(dados) : {});
  }

  buildFrameworks(){
    const values = this.frameworks.map(v => new FormControl(false));
    return this.formBuilder.array(values, FormValidations.requiredMinCheckbox(1));
    // return [
    //   new FormControl(false),
    //   new FormControl(false),
    //   new FormControl(false),
    //   new FormControl(false)
    // ];
  }

  /* Utilizando a Classe FormValidations */
  // requiredMinCheckbox(min = 1){
  //   const validator = (formArray: FormArray) => {
  //     /* Programação Estruturada */
  //     // const values = formArray.controls;
  //     // let totalChecked = 0 
  //     // for(let i = 0; i < values.length; i++){
  //     //   if(values[i].value){
  //     //     totalChecked += 1;
  //     //   }
  //     // }

  //     /* Programação Reativa (Funcional) */
  //     const totalChecked = formArray.controls
  //                             .map( v => v.value )
  //                             .reduce((total, current) => current ? total + current : total, 0);
  //     return totalChecked >= min ? null : { required: true };
  //   };
  //   return validator;
  // }

  onSubmit(){
    console.log(this.formulario);
    
    let valueSubmit = Object.assign({}, this.formulario.value);
    
    valueSubmit = Object.assign(valueSubmit, {
      frameworks: valueSubmit.frameworks
      .map((v, i) => v ? this.frameworks[i] : null)
      .filter(v => v != null)
    });
    
    console.log(valueSubmit);

    if(this.formulario.valid){
      this.http
          .post(
            'https://httpbin.org/post', 
            JSON.stringify(valueSubmit)
          )
          .pipe(map(res => res))
          .subscribe(
            dados => {
              console.log(dados);
              // Reseta o formulário após o sucesso do envio
              this.formulario.reset();
            },
            (error: any) => alert('Erro: ' + error)
          );
    } else {
      console.log('Formulário inválido!');
      this.verificaValidacoesForm(this.formulario);
    }

  }

  /* Validação de Campos de Forma Recursiva */
  verificaValidacoesForm(formGroup: FormGroup){
    Object.keys(formGroup.controls).forEach(
      campo => {
        // console.log(campo);
        const controle = formGroup.get(campo);
        controle.markAsDirty();
        if(controle instanceof FormGroup){
          this.verificaValidacoesForm(controle);
        }
      }
    );
  }

  resetar(){
    // Reseta o formulário
    this.formulario.reset();
  }

  verificaValidTouched(campo: string){
    // this.formulario.controls(campo)
    return !this.formulario.get(campo).valid && (this.formulario.get(campo).touched || this.formulario.get(campo).dirty);
  }

  verificaRequired(campo: string){
    return this.formulario.get(campo).hasError('required') && (this.formulario.get(campo).touched || this.formulario.get(campo).dirty);
  }

  // Não funcionou corretamente devido a versão do Angular, na versão dois não possui a validação nativa para email, foi necessário substituir pelo pattern
  verificaEmailInvalido(){
    let campoEmail = this.formulario.get('email');
    if (campoEmail.errors){
      // return campoEmail.errors['email'] && campoEmail.touched;
      return campoEmail.errors['pattern'] && campoEmail.touched;
    }
  }

  aplicaCssErro(campo: string){
    return {
      'has-error': this.verificaValidTouched(campo),
      'has-feedback': this.verificaValidTouched(campo)
    }
  }

  // consultaCEP(){
  //   var cepControl = this.formulario.get('endereco.cep');
  //   var cep = cepControl ? cepControl.value : ''.replace(/\D/g, '');
  //   // Verifica se campo cep possui valor informado.
  //   if (cep != null && cep !== "") {
  //     this.cepService.consultaCEP(cep)
  //       .subscribe(dados => this.popularDadosForm(dados));
  //   }
  // }

  popularDadosForm(dados: any){
    console.log();
    // 1. USANDO PATCHVALUE (Recomendado para preenchimentos parciais de API)
    this.formulario.patchValue({
      endereco: {
        //cep: dados.cep,
        rua: dados.logradouro,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.localidade,
        estado: dados.uf
      }
    });

    /* 
      Nota sobre setValue():
      Se você quisesse usar o setValue(), seria obrigado a informar 
      TODOS os campos do grupo 'endereco', incluindo o próprio cep:

      this.formulario.setValue({
        endereco: {
          cep: cep, // obrigatório passar se não quiser que limpe
          rua: dados.logradouro,
          bairro: dados.bairro,
          cidade: dados.localidade,
          estado: dados.uf
        }
      });
    */

    /* Exemplo de setValue Exclusivo */
    this.formulario.get('endereco.numero').setValue('0');
  }

  setarCargo(){
    const cargo = { nome: 'Dev', nivel: 'Pleno', desc: 'Dev Pleno' };
    this.formulario.get('cargo').setValue(cargo);
  }

  compararCargos(obj1, obj2){
    return obj1 && obj2 ? (obj1.nome === obj2.nome && obj1.nivel === obj2.nivel) : obj1 === obj2;
  }

  setarTecnologias(){
    this.formulario.get('tecnologias').setValue(['java', 'javascript', 'php']);
  }

  validarEmail(formControl: FormControl) {

    return this.verificaEmailService.verificarEmail(formControl.value)
      .pipe(map( emailExiste => emailExiste ? { emailInvalido : true } : null));

  }
}

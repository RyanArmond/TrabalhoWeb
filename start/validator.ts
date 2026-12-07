/*
|--------------------------------------------------------------------------
| Validator file
|--------------------------------------------------------------------------
|
| The validator file is used for configuring global transforms for VineJS.
| The transform below converts all VineJS date outputs from JavaScript
| Date objects to Luxon DateTime instances, so that validated dates are
| ready to use with Lucid models and other parts of the app that expect
| Luxon DateTime.
|
*/

import { DateTime } from 'luxon'
import vine, { SimpleMessagesProvider, VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

vine.messagesProvider = new SimpleMessagesProvider({
  'required': 'Este campo é obrigatório.',
  'string': 'Valor inválido.',
  'number': 'Informe um número válido.',
  'min': 'O valor deve ser no mínimo {{ min }}.',
  'email': 'Informe um e-mail válido.',
  'enum': 'Selecione uma opção válida.',
  'minLength': 'Deve ter pelo menos {{ min }} caracteres.',
  'maxLength': 'Deve ter no máximo {{ max }} caracteres.',
  'fixedLength': 'Informe um número de celular com DDD (11 dígitos).',
  'regex': 'Formato inválido.',
  'date': 'Informe uma data válida.',
  'date.beforeOrEqual': 'A data de nascimento não pode ser futura.',
  'sameAs': 'As senhas não coincidem.',
  'file.size': 'O arquivo excede o tamanho máximo permitido ({{ size }}).',
  'file.extname': 'Formato de arquivo inválido.',
  'database.unique': 'Este valor já está cadastrado.',
  'username.regex': 'Use apenas letras, números, ponto ou underline (sem espaços).',
  'username.database.unique': 'Este nome de usuário já está em uso.',
  'email.database.unique': 'Este e-mail já está cadastrado.',
  'phoneNumber.regex': 'Informe um celular brasileiro válido com DDD e 9 na frente.',
  'phoneNumber.database.unique': 'Este celular já está cadastrado.',
  'model_number.database.unique': 'Já existe um produto cadastrado com este número de modelo.',
})

VineDate.transform((value) => DateTime.fromJSDate(value))

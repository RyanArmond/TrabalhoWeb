import vine, { SimpleMessagesProvider } from '@vinejs/vine'

const email = () => vine.string().trim().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)
const username = () =>
  vine
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_.]+$/)
    .minLength(3)
    .maxLength(30)

const phoneNumber = () =>
  vine
    .string()
    .parse((value) => {
      if (typeof value !== 'string') return value
      const digits = value.replace(/\D/g, '')
      return digits === '' ? null : digits
    })
    .fixedLength(11)
    .regex(/^[1-9]{2}9\d{8}$/)

const authMessages = new SimpleMessagesProvider({
  'required': 'Este campo é obrigatório.',
  'string': 'Valor inválido.',
  'email': 'Informe um e-mail válido.',
  'minLength': 'Deve ter pelo menos {{ min }} caracteres.',
  'maxLength': 'Deve ter no máximo {{ max }} caracteres.',
  'fixedLength': 'Informe um número de celular com DDD (11 dígitos).',
  'regex': 'Formato inválido.',
  'date': 'Informe uma data válida.',
  'date.beforeOrEqual': 'A data de nascimento não pode ser futura.',
  'sameAs': 'As senhas não coincidem.',
  'database.unique': 'Este valor já está cadastrado.',
  'username.regex': 'Use apenas letras, números, ponto ou underline (sem espaços).',
  'username.database.unique': 'Este nome de usuário já está em uso.',
  'email.database.unique': 'Este e-mail já está cadastrado.',
  'phoneNumber.regex': 'Informe um celular brasileiro válido com DDD e 9 na frente.',
  'phoneNumber.database.unique': 'Este celular já está cadastrado.',
})

export const signupValidator = vine.create({
  username: username().unique({
    table: 'users',
    column: 'username',
  }),

  email: email()
    .unique({ table: 'users', column: 'email' })
    .optional()
    .requiredWhen((field) => !field.data.phoneNumber),

  phoneNumber: phoneNumber()
    .unique({ table: 'users', column: 'phone_number' })
    .optional()
    .requiredWhen((field) => !field.data.email),

  birthDate: vine.date({ formats: ['YYYY-MM-DD'] }).beforeOrEqual('today'),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

signupValidator.messagesProvider = authMessages

export const loginValidator = vine.create({
  email: vine.string().trim().minLength(3).maxLength(254),
  password: password(),
})

loginValidator.messagesProvider = authMessages

export const updateProfileValidator = vine.withMetaData<{ userId: number }>().create({
  username: username().unique({
    table: 'users',
    column: 'username',
    filter: (db, _value, field) => {
      db.whereNot('id', field.meta.userId)
    },
  }),

  displayName: vine.string().trim().maxLength(50).optional(),
  bio: vine.string().trim().maxLength(160).optional(),

  email: email()
    .unique({
      table: 'users',
      column: 'email',
      filter: (db, _value, field) => {
        db.whereNot('id', field.meta.userId)
      },
    })
    .optional()
    .requiredWhen((field) => !field.data.phoneNumber),

  phoneNumber: phoneNumber()
    .unique({
      table: 'users',
      column: 'phone_number',
      filter: (db, _value, field) => {
        db.whereNot('id', field.meta.userId)
      },
    })
    .optional()
    .requiredWhen((field) => !field.data.email),

  avatar_file: vine
    .file({
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })
    .optional(),
})

updateProfileValidator.messagesProvider = authMessages

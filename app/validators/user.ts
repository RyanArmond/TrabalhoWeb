import vine, { SimpleMessagesProvider } from '@vinejs/vine'

const email = () => vine.string().trim().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

const authMessages = new SimpleMessagesProvider({
  'required': 'Este campo é obrigatório.',
  'string': 'Valor inválido.',
  'email': 'Informe um e-mail válido.',
  'minLength': 'Deve ter pelo menos {{ min }} caracteres.',
  'maxLength': 'Deve ter no máximo {{ max }} caracteres.',
  'regex': 'Formato inválido.',
  'date': 'Informe uma data válida.',
  'date.beforeOrEqual': 'A data de nascimento não pode ser futura.',
  'sameAs': 'As senhas não coincidem.',
  'database.unique': 'Este valor já está cadastrado.',
  'username.regex': 'Use apenas letras, números, ponto ou underline (sem espaços).',
  'username.database.unique': 'Este nome de usuário já está em uso.',
  'email.database.unique': 'Este e-mail já está cadastrado.',
  'phoneNumber.regex': 'Informe apenas números de celular válidos.',
  'phoneNumber.database.unique': 'Este celular já está cadastrado.',
})

export const signupValidator = vine.create({
  username: vine
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_.]+$/)
    .minLength(3)
    .maxLength(30)
    .unique({ table: 'users', column: 'username' }),

  email: email()
    .unique({ table: 'users', column: 'email' })
    .optional()
    .requiredWhen((field) => !field.data.phoneNumber),

  phoneNumber: vine
    .string()
    .trim()
    .regex(/^[0-9()\s-]+$/)
    .minLength(10)
    .maxLength(15)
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

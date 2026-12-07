import vine from '@vinejs/vine'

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

export const loginValidator = vine.create({
  email: vine
    .string()
    .trim()
    .parse((value) => {
      if (typeof value !== 'string') return value
      const trimmed = value.trim()
      if (/^[0-9\s()+-]+$/.test(trimmed)) {
        const digits = trimmed.replace(/\D/g, '')
        if (digits.length === 11) return digits
      }
      return trimmed
    })
    .minLength(3)
    .maxLength(254),
  password: password(),
})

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

import vine from '@vinejs/vine'
import { PRODUCT_CATEGORIES } from '#models/product'

export const createProductValidator = vine.create({
  category: vine.enum(PRODUCT_CATEGORIES),
  brand: vine.string().trim().minLength(1).maxLength(100),
  model: vine.string().trim().minLength(1).maxLength(100),
  model_number: vine
    .string()
    .trim()
    .maxLength(100)
    .unique({ table: 'products', column: 'model_number', caseInsensitive: true })
    .optional(),
  price: vine
    .number()
    .parse((value) => {
      if (typeof value === 'string') {
        const clean = value.replace(',', '.').trim()
        return clean === '' ? null : clean
      }
      return value
    })
    .min(0)
    .optional(),
  specifications: vine.string().trim().maxLength(1000).optional(),
  image_file: vine
    .file({
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })
    .optional(),
  available_in_marketplace: vine.boolean().optional(),
})

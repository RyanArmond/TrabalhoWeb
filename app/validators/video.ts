import vine from '@vinejs/vine'
import type { FieldContext } from '@vinejs/vine/types'
import { PRODUCT_CATEGORIES } from '#models/product'

const hasProduct = (field: FieldContext) =>
  field.data.has_product === 'on' || field.data.has_product === true

export const createVideoValidator = vine.create({
  title: vine.string().trim().minLength(1).maxLength(150),
  description: vine.string().trim().maxLength(1000).optional(),

  video_file: vine.file({
    size: '100mb',
    extnames: ['mp4', 'webm', 'ogg', 'mov'],
  }),

  has_product: vine.boolean().optional(),
  product_id: vine.number().positive().optional(),
  product_model_number: vine.string().trim().maxLength(100).optional(),
  product_category: vine.enum(PRODUCT_CATEGORIES).optional().requiredWhen(hasProduct),
  product_brand: vine.string().trim().maxLength(100).optional().requiredWhen(hasProduct),
  product_model: vine.string().trim().maxLength(100).optional().requiredWhen(hasProduct),
  product_specifications: vine.string().trim().maxLength(1000).optional(),
})

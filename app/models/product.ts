import { ProductSchema } from '#database/schema'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Video from '#models/video'

export const PRODUCT_CATEGORIES = [
  'Tecnologia',
  'Beleza',
  'Moda',
  'Cozinha',
  'Decorações',
  'Brinquedos e Jogos',
  'Ferramentas',
] as const

export default class Product extends ProductSchema {
  @hasMany(() => Video)
  declare videos: HasMany<typeof Video>
}

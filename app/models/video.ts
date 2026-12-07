import { VideoSchema } from '#database/schema'
import { belongsTo, manyToMany, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, ManyToMany, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import Product from '#models/product'
import Comment from '#models/comment'

export default class Video extends VideoSchema {
  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @manyToMany(() => User, {
    pivotTable: 'video_likes',
  })
  declare likedBy: ManyToMany<typeof User>

  @hasMany(() => Comment)
  declare comments: HasMany<typeof Comment>
}

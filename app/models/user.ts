import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Video from '#models/video'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email', 'username', 'phoneNumber'],
  passwordColumnName: 'password',
})

export default class User extends compose(UserSchema, AuthFinder) {
  @hasMany(() => Video)
  declare videos: HasMany<typeof Video>

  @manyToMany(() => Video, {
    pivotTable: 'video_likes',
  })
  declare likedVideos: ManyToMany<typeof Video>

  @manyToMany(() => User, {
    pivotTable: 'user_follows',
    pivotForeignKey: 'following_id',
    pivotRelatedForeignKey: 'follower_id',
  })
  declare followers: ManyToMany<typeof User>

  @manyToMany(() => User, {
    pivotTable: 'user_follows',
    pivotForeignKey: 'follower_id',
    pivotRelatedForeignKey: 'following_id',
  })
  declare following: ManyToMany<typeof User>

  get initials() {
    const reference = this.displayName || this.username || this.email || this.phoneNumber || 'US'
    const [first, last] = reference.split(' ')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }
}

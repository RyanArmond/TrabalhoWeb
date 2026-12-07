import { unlink } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'

import User from '#models/user'
import { updateProfileValidator } from '#validators/user'

export default class UsersController {
  async index({ request, response, view }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const users = await User.query().orderBy('username', 'asc').paginate(page, 5)
    users.baseUrl(request.url())

    if (page > users.lastPage && users.lastPage > 0) {
      return response.redirect(users.getUrl(users.lastPage), false)
    }

    return view.render('pages/users/index', { users })
  }

  async profile({ auth, view }: HttpContext) {
    const profileUser = auth.user!
    await this.loadProfileRelations(profileUser)

    return view.render('pages/users/show', {
      profileUser,
      isOwnProfile: true,
      isFollowing: false,
    })
  }

  async show({ params, auth, view }: HttpContext) {
    const profileUser = await User.findOrFail(params.id)
    await this.loadProfileRelations(profileUser)

    const isOwnProfile = auth.user?.id === profileUser.id
    const isFollowing =
      !isOwnProfile &&
      !!auth.user &&
      profileUser.followers.some((follower) => follower.id === auth.user!.id)

    return view.render('pages/users/show', {
      profileUser,
      isOwnProfile,
      isFollowing,
    })
  }

  async toggleFollow({ params, auth, response }: HttpContext) {
    const currentUser = auth.user!
    const targetUser = await User.findOrFail(params.id)

    if (currentUser.id === targetUser.id) {
      return response.redirect().back()
    }

    const existingFollow = await targetUser
      .related('followers')
      .query()
      .where('users.id', currentUser.id)
      .first()

    if (existingFollow) {
      await targetUser.related('followers').detach([currentUser.id])
    } else {
      await targetUser.related('followers').attach({
        [currentUser.id]: {
          created_at: DateTime.now().toSQL(),
        },
      })
    }

    return response.redirect().back()
  }

  async edit({ auth, view }: HttpContext) {
    const user = auth.user!
    return view.render('pages/users/edit', { user })
  }

  async update({ request, auth, response }: HttpContext) {
    const user = auth.user!

    const data = await request.validateUsing(updateProfileValidator, {
      meta: { userId: user.id },
    })

    if (data.avatar_file) {
      const oldAvatar = user.avatarUrl
      const fileName = `${Date.now()}_${user.id}.${data.avatar_file.extname}`
      await data.avatar_file.move(app.makePath('public/uploads/avatars'), {
        name: fileName,
      })
      user.avatarUrl = `/uploads/avatars/${fileName}`

      if (oldAvatar && oldAvatar.startsWith('/uploads/avatars/')) {
        await unlink(app.makePath('public', oldAvatar)).catch(() => {})
      }
    }

    user.username = data.username
    user.displayName = data.displayName || data.username
    user.bio = data.bio ?? null
    user.email = data.email ?? null
    user.phoneNumber = data.phoneNumber ?? null

    await user.save()

    return response.redirect().toRoute('users.profile')
  }

  private async loadProfileRelations(profileUser: User) {
    await Promise.all([
      profileUser.load('videos', (query) => query.orderBy('createdAt', 'desc')),
      profileUser.load('likedVideos', (query) => query.orderBy('video_likes.created_at', 'desc')),
      profileUser.load('followers', (query) => query.orderBy('username', 'asc')),
      profileUser.load('following', (query) => query.orderBy('username', 'asc')),
    ])
  }
}

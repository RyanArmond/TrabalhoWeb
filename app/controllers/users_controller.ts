import { unlink } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'

import User from '#models/user'
import { updateProfileValidator } from '#validators/user'

export default class UsersController {
  async index({ view }: HttpContext) {
    const users = await User.query().orderBy('username', 'asc')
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

  async update({ request, auth, response, session }: HttpContext) {
    const user = auth.user!

    const data = await request.validateUsing(updateProfileValidator, {
      meta: { userId: user.id },
    })

    const avatarFile = request.file('avatar_file', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })

    if (avatarFile) {
      if (!avatarFile.isValid) {
        session.flash('error', 'Envie uma imagem válida (JPG, PNG, WEBP ou GIF de até 5MB).')
        return response.redirect().back()
      }

      const oldAvatar = user.avatarUrl
      const fileName = `${Date.now()}_${user.id}.${avatarFile.extname}`
      await avatarFile.move(app.makePath('public/uploads/avatars'), {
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

import { unlink } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import User from '#models/user'

export default class UsersController {
  async index({ view }: HttpContext) {
    const users = await User.query().orderBy('username', 'asc')
    return view.render('pages/users/index', { users })
  }

  async profile({ auth, view }: HttpContext) {
    const profileUser = auth.user!
    await profileUser.load('videos', (query) => {
      query.orderBy('createdAt', 'desc')
    })
    await profileUser.load('likedVideos', (query) => {
      query.orderBy('video_likes.created_at', 'desc')
    })
    await profileUser.load('followers', (query) => {
      query.orderBy('username', 'asc')
    })
    await profileUser.load('following', (query) => {
      query.orderBy('username', 'asc')
    })

    return view.render('pages/users/show', {
      profileUser,
      isOwnProfile: true,
      isFollowing: false,
    })
  }

  async show({ params, auth, view }: HttpContext) {
    const profileUser = await User.findOrFail(params.id)
    await profileUser.load('videos', (query) => {
      query.orderBy('createdAt', 'desc')
    })
    await profileUser.load('likedVideos', (query) => {
      query.orderBy('video_likes.created_at', 'desc')
    })
    await profileUser.load('followers', (query) => {
      query.orderBy('username', 'asc')
    })
    await profileUser.load('following', (query) => {
      query.orderBy('username', 'asc')
    })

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
    const { username, displayName, bio, email, phoneNumber, avatarUrl } = request.only([
      'username',
      'displayName',
      'bio',
      'email',
      'phoneNumber',
      'avatarUrl',
    ])

    const cleanUsername = username?.trim()
    const cleanEmail = email?.trim() || null
    const cleanPhone = phoneNumber?.trim() || null

    if (!cleanUsername || cleanUsername.length < 3) {
      session.flash('error', 'O nome de usuário deve ter pelo menos 3 caracteres.')
      return response.redirect().back()
    }

    const duplicateUsername = await User.query()
      .where('username', cleanUsername)
      .whereNot('id', user.id)
      .first()
    if (duplicateUsername) {
      session.flash('error', 'Este nome de usuário já está em uso.')
      return response.redirect().back()
    }

    if (cleanEmail) {
      const duplicateEmail = await User.query()
        .where('email', cleanEmail)
        .whereNot('id', user.id)
        .first()
      if (duplicateEmail) {
        session.flash('error', 'Este email já está em uso por outra conta.')
        return response.redirect().back()
      }
    }

    if (cleanPhone) {
      const duplicatePhone = await User.query()
        .where('phoneNumber', cleanPhone)
        .whereNot('id', user.id)
        .first()
      if (duplicatePhone) {
        session.flash('error', 'Este celular já está em uso por outra conta.')
        return response.redirect().back()
      }
    }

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
    } else if (avatarUrl !== undefined) {
      user.avatarUrl = avatarUrl?.trim() || user.avatarUrl
    }

    user.username = cleanUsername
    user.displayName = displayName?.trim() || cleanUsername
    user.bio = bio?.trim() || null
    user.email = cleanEmail
    user.phoneNumber = cleanPhone

    await user.save()

    return response.redirect().toRoute('users.profile')
  }
}

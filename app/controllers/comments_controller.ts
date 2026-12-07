import type { HttpContext } from '@adonisjs/core/http'
import Comment from '#models/comment'
import Video from '#models/video'
import type User from '#models/user'
import { createCommentValidator } from '#validators/comment'

export default class CommentsController {
  private serializeComment(comment: Comment, videoOwnerId: number, currentUser?: User) {
    const canDelete = Boolean(
      currentUser &&
      (comment.userId === currentUser.id ||
        videoOwnerId === currentUser.id ||
        currentUser.role === 'admin')
    )

    return {
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt.toFormat('dd/MM/yyyy HH:mm'),
      canDelete,
      user: comment.user
        ? {
            id: comment.user.id,
            username: comment.user.username,
            displayName: comment.user.displayName || comment.user.username,
            avatarUrl: comment.user.avatarUrl,
          }
        : null,
    }
  }

  async index({ params, auth, response }: HttpContext) {
    const video = await Video.findOrFail(params.id)
    await Promise.all([
      video.load('user'),
      video.load('product'),
      video.load('comments', (query) => {
        query.preload('user').orderBy('createdAt', 'desc')
      }),
    ])

    return response.json({
      video: {
        id: video.id,
        title: video.title,
        description: video.description,
        createdAt: video.createdAt.toFormat('dd/MM/yyyy HH:mm'),
        user: video.user
          ? {
              id: video.user.id,
              username: video.user.username,
              displayName: video.user.displayName || video.user.username,
              avatarUrl: video.user.avatarUrl,
            }
          : null,
        product: video.product
          ? {
              id: video.product.id,
              category: video.product.category,
              brand: video.product.brand,
              model: video.product.model,
              modelNumber: video.product.modelNumber,
              specifications: video.product.specifications,
            }
          : null,
      },
      comments: video.comments.map((c) => this.serializeComment(c, video.userId, auth.user)),
    })
  }

  async store({ params, request, auth, response }: HttpContext) {
    const user = auth.user!
    const video = await Video.findOrFail(params.id)
    const { body } = await request.validateUsing(createCommentValidator)

    const comment = await Comment.create({
      body,
      userId: user.id,
      videoId: video.id,
    })
    await comment.load('user')

    const countRow = await Comment.query().where('videoId', video.id).count('* as total').first()
    const commentsCount = Number(countRow?.$extras.total || 0)

    return response.created({
      comment: this.serializeComment(comment, video.userId, user),
      commentsCount,
    })
  }

  async destroy({ params, auth, response }: HttpContext) {
    const user = auth.user!
    const comment = await Comment.findOrFail(params.id)
    await comment.load('video')

    const canDelete =
      comment.userId === user.id || comment.video.userId === user.id || user.role === 'admin'

    if (!canDelete) {
      return response.forbidden({ error: 'Você não tem permissão para excluir este comentário.' })
    }

    const videoId = comment.videoId
    await comment.delete()

    const countRow = await Comment.query().where('videoId', videoId).count('* as total').first()
    const commentsCount = Number(countRow?.$extras.total || 0)

    return response.json({ deleted: true, videoId, commentsCount })
  }
}

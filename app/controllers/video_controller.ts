import { unlink } from 'node:fs/promises'
import Video from '#models/video'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'

export default class VideoController {

    async feed({ request, view }: HttpContext) {
        const selectedId = Number(request.input('video'))
        let videos = await Video.query()
            .whereNotNull('url')
            .preload('user')
            .preload('likedBy', (query) => query.select('users.id'))
            .orderBy('createdAt', 'desc')

        if (selectedId) {
            const selected = videos.find((v) => v.id === selectedId)
            if (selected) {
                videos = [selected, ...videos.filter((v) => v.id !== selectedId)]
            }
        }

        return view.render('pages/home', { videos })
    }

    async index({ request, view }: HttpContext) {
        const search = request.input('search')?.trim()
        const query = Video.query().whereNotNull('url').orderBy('createdAt', 'desc')

        if (search) {
            query.where((subQuery) => {
                subQuery
                    .whereLike('title', `%${search}%`)
                    .orWhereLike('description', `%${search}%`)
            })
        }

        const videos = await query
        return view.render('pages/videos/index', { videos, search })
    }

    async create({ view }: HttpContext) {
        return view.render('pages/videos/create')
    }

    async store({ request, auth, response, session }: HttpContext) {
        const title = request.input('title')?.trim()
        const description = request.input('description')?.trim() || null

        if (!title) {
            session.flash('error', 'Informe um título para o vídeo.')
            return response.redirect().back()
        }

        const videoFile = request.file('video_file', {
            size: '100mb',
            extnames: ['mp4', 'webm', 'ogg', 'mov'],
        })
        let videoUrl = request.input('url')?.trim() || null

        if (videoFile) {
            if (!videoFile.isValid) {
                session.flash('error', 'Arquivo inválido. Envie um vídeo MP4, WebM, OGG ou MOV de até 100MB.')
                return response.redirect().back()
            }

            const fileName = `${Date.now()}_${auth.user?.id || 0}.${videoFile.extname}`
            await videoFile.move(app.makePath('public/uploads/videos'), {
                name: fileName,
            })
            videoUrl = `/uploads/videos/${fileName}`
        }

        if (!videoUrl) {
            session.flash('error', 'Selecione um arquivo de vídeo ou informe uma URL válida.')
            return response.redirect().back()
        }

        await Video.create({
            title,
            description,
            url: videoUrl,
            userId: auth.user?.id,
        })

        return response.redirect().toRoute('videos.index')
    }

    async show({ params, view }: HttpContext) {
        const video = await Video.findOrFail(params.id)
        await video.load('user')
        await video.load('likedBy', (query) => query.select('users.id'))
        return view.render('pages/videos/show', { video })
    }

    async toggleLike({ params, auth, response }: HttpContext) {
        const user = auth.user!
        const video = await Video.findOrFail(params.id)

        const existingLike = await video
            .related('likedBy')
            .query()
            .where('users.id', user.id)
            .first()

        if (existingLike) {
            await video.related('likedBy').detach([user.id])
        } else {
            await video.related('likedBy').attach({
                [user.id]: {
                    created_at: DateTime.now().toSQL(),
                },
            })
        }

        return response.redirect().back()
    }

    async destroy({ params, auth, response, session }: HttpContext) {
        const video = await Video.findOrFail(params.id)
        const user = auth.user

        if (!user || (video.userId !== user.id && user.role !== 'admin')) {
            session.flash('error', 'Você não tem permissão para excluir este vídeo')
            return response.redirect().back()
        }

        const fileUrl = video.url
        await video.delete()

        if (fileUrl && fileUrl.startsWith('/uploads/videos/')) {
            await unlink(app.makePath('public', fileUrl)).catch(() => {})
        }

        return response.redirect().toRoute('videos.index')
    }

}

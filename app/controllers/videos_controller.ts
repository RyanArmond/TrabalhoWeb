import { unlink } from 'node:fs/promises'
import Video from '#models/video'
import Product, { PRODUCT_CATEGORIES } from '#models/product'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'

export default class VideosController {

    async feed({ request, view }: HttpContext) {
        const selectedId = Number(request.input('video'))
        let videos = await Video.query()
            .whereNotNull('url')
            .preload('user')
            .preload('product')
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

    async adminIndex({ view }: HttpContext) {
        const videos = await Video.query()
            .preload('user')
            .preload('product')
            .orderBy('createdAt', 'desc')

        return view.render('pages/videos/admin', { videos })
    }

    async index({ request, view }: HttpContext) {
        const search = request.input('search')?.trim() || ''
        const type = request.input('type') === 'product' ? 'product' : 'video'
        const category = request.input('category')?.trim() || ''
        const productId = Number(request.input('productId')) || null

        const selectedProduct = productId ? await Product.find(productId) : null
        const query = Video.query().whereNotNull('url').orderBy('createdAt', 'desc')

        if (productId) {
            query.where('productId', productId)
        } else if (type === 'product' || category) {
            query.whereHas('product', (productQuery) => {
                if (category) {
                    productQuery.where('category', category)
                }

                if (search) {
                    productQuery.where((subQuery) => {
                        subQuery
                            .whereLike('brand', `%${search}%`)
                            .orWhereLike('model', `%${search}%`)
                            .orWhereLike('model_number', `%${search}%`)
                            .orWhereLike('category', `%${search}%`)
                            .orWhereLike('specifications', `%${search}%`)
                    })
                }
            })
        } else if (search) {
            query.where((subQuery) => {
                subQuery
                    .whereLike('title', `%${search}%`)
                    .orWhereLike('description', `%${search}%`)
            })
        }

        const videos = await query
        return view.render('pages/videos/index', {
            videos,
            search,
            type,
            category,
            selectedProduct,
            categories: PRODUCT_CATEGORIES,
        })
    }

    async create({ request, view }: HttpContext) {
        const productId = Number(request.input('productId')) || null
        const preselectedProduct = productId ? await Product.find(productId) : null
        return view.render('pages/videos/create', {
            categories: PRODUCT_CATEGORIES,
            preselectedProduct,
        })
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

        if (!videoFile) {
            session.flash('error', 'Selecione um arquivo de vídeo para enviar.')
            return response.redirect().back()
        }

        if (!videoFile.isValid) {
            session.flash('error', 'Arquivo inválido. Envie um vídeo MP4, WebM, OGG ou MOV de até 100MB.')
            return response.redirect().back()
        }

        let productId: number | null = null
        const hasProduct = request.input('has_product') === 'on'

        if (hasProduct) {
            const selectedProductId = Number(request.input('product_id'))
            const modelNumber = request.input('product_model_number')?.trim() || null
            const category = request.input('product_category')?.trim()
            const brand = request.input('product_brand')?.trim()
            const model = request.input('product_model')?.trim()
            const specifications = request.input('product_specifications')?.trim() || null

            if (!category || !(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
                session.flash('error', 'Selecione uma categoria válida para o produto.')
                return response.redirect().back()
            }

            if (!brand || !model) {
                session.flash('error', 'Informe a marca e o modelo do produto.')
                return response.redirect().back()
            }

            let product: Product | null = null

            if (selectedProductId) {
                const candidate = await Product.find(selectedProductId)
                if (
                    candidate &&
                    candidate.category === category &&
                    candidate.brand.toLowerCase() === brand.toLowerCase() &&
                    candidate.model.toLowerCase() === model.toLowerCase()
                ) {
                    product = candidate
                }
            }

            if (!product && modelNumber) {
                product = await Product.query()
                    .whereRaw('LOWER(model_number) = ?', [modelNumber.toLowerCase()])
                    .first()
            }

            if (!product) {
                product = await Product.query()
                    .where('category', category)
                    .whereRaw('LOWER(brand) = ?', [brand.toLowerCase()])
                    .whereRaw('LOWER(model) = ?', [model.toLowerCase()])
                    .first()
            }

            if (!product) {
                product = await Product.create({
                    category,
                    brand,
                    model,
                    modelNumber,
                    specifications,
                })
            }

            productId = product.id
        }

        const fileName = `${Date.now()}_${auth.user?.id || 0}.${videoFile.extname}`
        await videoFile.move(app.makePath('public/uploads/videos'), {
            name: fileName,
        })
        const videoUrl = `/uploads/videos/${fileName}`

        await Video.create({
            title,
            description,
            url: videoUrl,
            userId: auth.user?.id,
            productId,
        })

        return response.redirect().toRoute('videos.index')
    }

    async show({ params, view }: HttpContext) {
        const video = await Video.findOrFail(params.id)
        await video.load('user')
        await video.load('product')
        await video.load('likedBy', (query) => query.select('users.id'))
        return view.render('pages/videos/show', { video })
    }

    async toggleLike({ params, auth, request, response }: HttpContext) {
        const user = auth.user!
        const video = await Video.findOrFail(params.id)

        const existingLike = await video
            .related('likedBy')
            .query()
            .where('users.id', user.id)
            .first()

        let liked = false

        if (existingLike) {
            await video.related('likedBy').detach([user.id])
            liked = false
        } else {
            await video.related('likedBy').attach({
                [user.id]: {
                    created_at: DateTime.now().toSQL(),
                },
            })
            liked = true
        }

        if (
            request.accepts(['html', 'json']) === 'json' ||
            request.header('x-requested-with') === 'XMLHttpRequest'
        ) {
            const countRow = await video.related('likedBy').query().count('* as total').first()
            const likesCount = Number(countRow?.$extras.total || 0)
            return response.json({ liked, likesCount })
        }

        return response.redirect().back()
    }

    async destroy({ params, auth, request, response, session }: HttpContext) {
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

        if ((request.header('referer') || '').includes('/admin/videos')) {
            return response.redirect().toRoute('videos.admin')
        }

        return response.redirect().toRoute('videos.index')
    }

}

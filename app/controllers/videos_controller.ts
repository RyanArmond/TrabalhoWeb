import { unlink } from 'node:fs/promises'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import { inject } from '@adonisjs/core'
import app from '@adonisjs/core/services/app'
import Video from '#models/video'
import ProductService from '#services/product_service'
import Product, { PRODUCT_CATEGORIES } from '#models/product'
import { createVideoValidator } from '#validators/video'

const queryText = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

@inject()
export default class VideosController {
  constructor(protected productService: ProductService) {}

  async feed({ request, view }: HttpContext) {
    const selectedId = Number(request.input('video'))
    let videos = await Video.query()
      .preload('user')
      .preload('product')
      .preload('likedBy', (query) => query.select('users.id'))
      .withCount('comments', (query) => query.as('commentsCount'))
      .orderBy('createdAt', 'desc')

    if (selectedId) {
      const selected = videos.find((v) => v.id === selectedId)
      if (selected) {
        videos = [selected, ...videos.filter((v) => v.id !== selectedId)]
      }
    }

    return view.render('pages/videos/home', { videos })
  }

  async adminIndex({ request, response, view }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const videos = await Video.query()
      .preload('user')
      .preload('product')
      .orderBy('createdAt', 'desc')
      .paginate(page, 5)
    videos.baseUrl(request.url())

    if (page > videos.lastPage && videos.lastPage > 0) {
      return response.redirect(videos.getUrl(videos.lastPage), false)
    }

    return view.render('pages/videos/admin', { videos })
  }

  async index({ request, response, view, session }: HttpContext) {
    const search = queryText(request.input('search'))
    const rawCategory = queryText(request.input('category'))
    const type =
      request.input('type') === 'product' || (!request.input('type') && rawCategory)
        ? 'product'
        : 'video'
    const category = type === 'product' ? rawCategory : ''
    const productId = Number(request.input('productId')) || null

    const selectedProduct = productId ? await Product.find(productId) : null

    if (productId && !selectedProduct) {
      session.flash('error', 'Produto não encontrado.')
      return response.redirect().withQs(false).toRoute('videos.index')
    }
    const query = Video.query().orderBy('createdAt', 'desc')

    if (productId) {
      query.where('productId', productId)
    } else if (type === 'product') {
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
        subQuery.whereLike('title', `%${search}%`).orWhereLike('description', `%${search}%`)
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

  async store({ request, auth, response }: HttpContext) {
    const data = await request.validateUsing(createVideoValidator)
    let productId: number | null = null

    if (data.has_product) {
      const product = await this.productService.findOrCreate({
        selectedProductId: data.product_id,
        modelNumber: data.product_model_number,
        category: data.product_category!,
        brand: data.product_brand!,
        model: data.product_model!,
        specifications: data.product_specifications,
      })
      productId = product.id
    }

    const fileName = `${Date.now()}_${auth.user!.id}.${data.video_file.extname}`
    await data.video_file.move(app.makePath('public/uploads/videos'), {
      name: fileName,
    })
    const videoUrl = `/uploads/videos/${fileName}`

    await Video.create({
      title: data.title,
      description: data.description ?? null,
      url: videoUrl,
      userId: auth.user!.id,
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

    const existingLike = await video.related('likedBy').query().where('users.id', user.id).first()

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

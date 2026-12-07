import { randomUUID } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import Product, { PRODUCT_CATEGORIES } from '#models/product'
import { createProductValidator } from '#validators/product'

const queryText = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export default class ProductsController {
  async index({ request, response, view }: HttpContext) {
    const search = queryText(request.input('search'))
    const category = queryText(request.input('category'))
    const page = Math.max(1, Number(request.input('page', 1)) || 1)

    const query = Product.query()
      .where('available_in_marketplace', true)
      .withCount('videos', (q) => q.as('videosCount'))
      .orderBy('createdAt', 'desc')

    if (category) {
      query.where('category', category)
    }

    if (search) {
      query.where((subQuery) => {
        subQuery
          .whereLike('brand', `%${search}%`)
          .orWhereLike('model', `%${search}%`)
          .orWhereLike('model_number', `%${search}%`)
          .orWhereLike('category', `%${search}%`)
          .orWhereLike('specifications', `%${search}%`)
      })
    }

    const products = await query.paginate(page, 9)
    products.baseUrl(request.url())
    products.queryString(request.qs())

    if (page > products.lastPage && products.lastPage > 0) {
      return response.redirect(products.getUrl(products.lastPage), false)
    }

    return view.render('pages/products/index', {
      products,
      search,
      category,
      categories: PRODUCT_CATEGORIES,
    })
  }

  async create({ view }: HttpContext) {
    return view.render('pages/products/create', { categories: PRODUCT_CATEGORIES })
  }

  async store({ request, response }: HttpContext) {
    const data = await request.validateUsing(createProductValidator)

    let imageUrl: string | null = null
    if (data.image_file) {
      const fileName = `${Date.now()}_${randomUUID()}.${data.image_file.extname}`
      await data.image_file.move(app.makePath('public/uploads/products'), {
        name: fileName,
      })
      imageUrl = `/uploads/products/${fileName}`
    }

    const product = await Product.create({
      category: data.category,
      brand: data.brand,
      model: data.model,
      modelNumber: data.model_number ?? null,
      specifications: data.specifications ?? null,
      price: data.price ?? null,
      imageUrl,
      availableInMarketplace: Boolean(data.available_in_marketplace),
    })

    return response.redirect().toRoute('products.show', { id: product.id })
  }

  async show({ params, view }: HttpContext) {
    const product = await Product.findOrFail(params.id)
    await product.load('videos', (query) => {
      query.whereNotNull('url').preload('user').orderBy('createdAt', 'desc')
    })

    return view.render('pages/products/show', { product })
  }

  async destroy({ params, response }: HttpContext) {
    const product = await Product.findOrFail(params.id)
    const oldImage = product.imageUrl
    await product.delete()

    if (oldImage && oldImage.startsWith('/uploads/products/')) {
      await unlink(app.makePath('public', oldImage)).catch(() => {})
    }

    return response.redirect().toRoute('products.index')
  }

  async suggest({ request }: HttpContext) {
    const q = queryText(request.input('q'))
    const category = queryText(request.input('category'))
    const brand = queryText(request.input('brand'))
    const model = queryText(request.input('model'))

    if (!q && !category && !brand && !model) {
      return []
    }

    const query = Product.query()

    if (category) {
      query.where('category', category)
    }

    if (q) {
      query.where((subQuery) => {
        subQuery
          .whereLike('brand', `%${q}%`)
          .orWhereLike('model', `%${q}%`)
          .orWhereLike('model_number', `%${q}%`)
          .orWhereLike('category', `%${q}%`)
      })
    }

    if (brand) {
      query.whereLike('brand', `%${brand}%`)
    }

    if (model) {
      query.whereLike('model', `%${model}%`)
    }

    const products = await query.orderBy('brand', 'asc').orderBy('model', 'asc').limit(8)
    return products
  }

  async findByModelNumber({ request }: HttpContext) {
    const modelNumber = queryText(request.input('modelNumber'))

    if (!modelNumber) {
      return { found: false, product: null }
    }

    const product = await Product.query()
      .whereRaw('LOWER(model_number) = ?', [modelNumber.toLowerCase()])
      .first()

    if (!product) {
      return { found: false, product: null }
    }

    return { found: true, product }
  }
}

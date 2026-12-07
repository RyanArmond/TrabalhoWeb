import { unlink } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import Product, { PRODUCT_CATEGORIES } from '#models/product'

export default class ProductsController {
  async index({ request, view }: HttpContext) {
    const search = request.input('search')?.trim() || ''
    const category = request.input('category')?.trim() || ''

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
          .orWhereLike('specifications', `%${search}%`)
      })
    }

    const products = await query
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

  async store({ request, response, session }: HttpContext) {
    const category = request.input('category')?.trim()
    const brand = request.input('brand')?.trim()
    const model = request.input('model')?.trim()
    const modelNumber = request.input('model_number')?.trim() || null
    const specifications = request.input('specifications')?.trim() || null
    const rawPrice = request.input('price')?.toString().replace(',', '.').trim()
    const price = rawPrice ? Number(rawPrice) : null
    const availableInMarketplace = request.input('available_in_marketplace') === 'on'

    if (!category || !(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      session.flash('error', 'Selecione uma categoria válida.')
      return response.redirect().back()
    }

    if (!brand || !model) {
      session.flash('error', 'Informe a marca e o modelo do produto.')
      return response.redirect().back()
    }

    if (price !== null && (Number.isNaN(price) || price < 0)) {
      session.flash('error', 'Informe um preço válido.')
      return response.redirect().back()
    }

    if (modelNumber) {
      const existingByCode = await Product.query()
        .whereRaw('LOWER(model_number) = ?', [modelNumber.toLowerCase()])
        .first()
      if (existingByCode) {
        session.flash('error', 'Já existe um produto cadastrado com este número de modelo.')
        return response.redirect().back()
      }
    }

    let imageUrl: string | null = null
    const imageFile = request.file('image_file', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })

    if (imageFile) {
      if (!imageFile.isValid) {
        session.flash('error', 'Envie uma imagem válida (JPG, PNG, WEBP ou GIF de até 5MB).')
        return response.redirect().back()
      }

      const fileName = `${Date.now()}.${imageFile.extname}`
      await imageFile.move(app.makePath('public/uploads/products'), {
        name: fileName,
      })
      imageUrl = `/uploads/products/${fileName}`
    }

    const product = await Product.create({
      category,
      brand,
      model,
      modelNumber,
      specifications,
      price,
      imageUrl,
      availableInMarketplace,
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

  async destroy({ params, auth, response, session }: HttpContext) {
    const user = auth.user
    if (!user || user.role !== 'admin') {
      session.flash('error', 'Apenas administradores podem remover produtos da base.')
      return response.redirect().back()
    }

    const product = await Product.findOrFail(params.id)
    const oldImage = product.imageUrl
    await product.delete()

    if (oldImage && oldImage.startsWith('/uploads/products/')) {
      await unlink(app.makePath('public', oldImage)).catch(() => {})
    }

    return response.redirect().toRoute('products.index')
  }

  async suggest({ request }: HttpContext) {
    const q = request.input('q')?.trim()
    const category = request.input('category')?.trim()
    const brand = request.input('brand')?.trim()
    const model = request.input('model')?.trim()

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
    const modelNumber = request.input('modelNumber')?.trim()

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

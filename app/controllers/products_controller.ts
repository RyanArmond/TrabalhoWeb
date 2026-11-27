import type { HttpContext } from '@adonisjs/core/http'
import Product from '#models/product'

export default class ProductsController {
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

import Product from '#models/product'

export type FindOrCreateProductInput = {
  selectedProductId?: number
  modelNumber?: string | null
  category: string
  brand: string
  model: string
  specifications?: string | null
}

export default class ProductService {
  async findOrCreate(input: FindOrCreateProductInput): Promise<Product> {
    const { selectedProductId, category, brand, model } = input
    const modelNumber = input.modelNumber ?? null
    const specifications = input.specifications ?? null

    if (selectedProductId) {
      const candidate = await Product.find(selectedProductId)
      if (
        candidate &&
        candidate.category === category &&
        candidate.brand.toLowerCase() === brand.toLowerCase() &&
        candidate.model.toLowerCase() === model.toLowerCase()
      ) {
        return candidate
      }
    }

    if (modelNumber) {
      const byModelNumber = await Product.query()
        .whereRaw('LOWER(model_number) = ?', [modelNumber.toLowerCase()])
        .first()
      if (byModelNumber) return byModelNumber
    }

    const existing = await Product.query()
      .where('category', category)
      .whereRaw('LOWER(brand) = ?', [brand.toLowerCase()])
      .whereRaw('LOWER(model) = ?', [model.toLowerCase()])
      .first()
    if (existing) return existing

    return Product.create({
      category,
      brand,
      model,
      modelNumber,
      specifications,
    })
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'products'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.decimal('price', 10, 2).nullable()
      table.string('image_url').nullable()
      table.boolean('available_in_marketplace').notNullable().defaultTo(false).index()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('price')
      table.dropColumn('image_url')
      table.dropColumn('available_in_marketplace')
    })
  }
}

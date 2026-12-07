import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import User from '#models/user'

export default class extends BaseSeeder {
  async run() {
    await User.firstOrCreate(
      { email: 'admin@gmail.com' },
      {
        username: 'admin',
        displayName: 'Administrador',
        email: 'admin@gmail.com',
        birthDate: DateTime.fromISO('2000-01-01'),
        password: '12345678',
        role: 'admin',
      }
    )
  }
}

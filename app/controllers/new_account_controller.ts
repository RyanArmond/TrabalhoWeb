import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

export default class NewAccountController {
  async create({ view }: HttpContext) {
    return view.render('pages/auth/signup', {
      today: DateTime.now().toISODate(),
    })
  }

  async store({ request, response, auth }: HttpContext) {
    const { username, email, phoneNumber, birthDate, password } =
      await request.validateUsing(signupValidator)
    const user = await User.create({
      username,
      email,
      phoneNumber,
      birthDate,
      displayName: username,
      password,
    })

    await auth.use('web').login(user)
    return response.redirect().toRoute('home')
  }
}

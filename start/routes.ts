import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.where('id', router.matchers.number())

router.get('/', [controllers.Videos, 'feed']).as('home')

// Marketplace
router
  .group(() => {
    router.get('/', [controllers.Products, 'index']).as('products.index')
    router
      .get('/create', [controllers.Products, 'create'])
      .use(middleware.auth())
      .as('products.create')
    router.post('/', [controllers.Products, 'store']).use(middleware.auth()).as('products.store')
    router.get('/:id', [controllers.Products, 'show']).as('products.show')
    router
      .delete('/:id', [controllers.Products, 'destroy'])
      .use([middleware.auth(), middleware.admin()])
      .as('products.destroy')
  })
  .prefix('/marketplace')

// Produtos (API interna para autocomplete)
router
  .group(() => {
    router.get('/suggest', [controllers.Products, 'suggest']).as('products.suggest')
    router
      .get('/by-model-number', [controllers.Products, 'findByModelNumber'])
      .as('products.by_model_number')
  })
  .prefix('/products')

// Perfil do usuário logado
router
  .group(() => {
    router.get('/', [controllers.Users, 'profile']).as('users.profile')
    router.get('/edit', [controllers.Users, 'edit']).as('users.edit')
    router.put('/', [controllers.Users, 'update']).as('users.update')
  })
  .prefix('/profile')
  .use(middleware.auth())

// Usuários
router
  .group(() => {
    router
      .get('/', [controllers.Users, 'index'])
      .use([middleware.auth(), middleware.admin()])
      .as('users.index')
    router.get('/:id', [controllers.Users, 'show']).as('users.show')
    router
      .post('/:id/follow', [controllers.Users, 'toggleFollow'])
      .use(middleware.auth())
      .as('users.follow')
  })
  .prefix('/users')

// Autenticação
router
  .group(() => {
    router.get('/signup', [controllers.NewAccount, 'create']).as('new_account.create')
    router.post('/signup', [controllers.NewAccount, 'store']).as('new_account.store')
    router.get('/login', [controllers.Session, 'create']).as('session.create')
    router.post('/login', [controllers.Session, 'store']).as('session.store')
  })
  .use(middleware.guest())

router
  .post('/logout', [controllers.Session, 'destroy'])
  .use(middleware.auth())
  .as('session.destroy')

// Painel do Admin - Vídeos
router
  .get('/admin/videos', [controllers.Videos, 'adminIndex'])
  .use([middleware.auth(), middleware.admin()])
  .as('videos.admin')

// Vídeos
router
  .group(() => {
    router.get('/', [controllers.Videos, 'index']).as('videos.index')
    router.get('/create', [controllers.Videos, 'create']).use(middleware.auth()).as('videos.create')
    router.post('/', [controllers.Videos, 'store']).use(middleware.auth()).as('videos.store')
    router.get('/:id', [controllers.Videos, 'show']).as('videos.show')
    router
      .post('/:id/like', [controllers.Videos, 'toggleLike'])
      .use(middleware.auth())
      .as('videos.like')
    router.get('/:id/comments', [controllers.Comments, 'index']).as('videos.comments.index')
    router
      .post('/:id/comments', [controllers.Comments, 'store'])
      .use(middleware.auth())
      .as('videos.comments.store')
    router
      .delete('/:id', [controllers.Videos, 'destroy'])
      .use(middleware.auth())
      .as('videos.destroy')
  })
  .prefix('/videos')
router
  .delete('/comments/:id', [controllers.Comments, 'destroy'])
  .use(middleware.auth())
  .as('comments.destroy')

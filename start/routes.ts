import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

const VideoController = () => import('#controllers/videos_controller')
const ProductsController = () => import('#controllers/products_controller')

router.get('/', [VideoController, 'feed']).as('home')

router.get('/marketplace', [ProductsController, 'index']).as('products.index')
router.get('/marketplace/create', [ProductsController, 'create']).use(middleware.auth()).as('products.create')
router.post('/marketplace', [ProductsController, 'store']).use(middleware.auth()).as('products.store')
router.get('/marketplace/:id', [ProductsController, 'show']).as('products.show')
router.delete('/marketplace/:id', [ProductsController, 'destroy']).use([middleware.auth(), middleware.admin()]).as('products.destroy')
router.get('/products/suggest', [ProductsController, 'suggest']).as('products.suggest')
router.get('/products/by-model-number', [ProductsController, 'findByModelNumber']).as('products.by_model_number')

router.get('/profile', [controllers.Users, 'profile']).use(middleware.auth()).as('users.profile')
router.get('/profile/edit', [controllers.Users, 'edit']).use(middleware.auth()).as('users.edit')
router.post('/profile', [controllers.Users, 'update']).use(middleware.auth()).as('users.update')

router.get('users', [controllers.Users, 'index']).use([middleware.auth(), middleware.admin()])
router.get('users/:id', [controllers.Users, 'show']).as('users.show')
router.post('users/:id/follow', [controllers.Users, 'toggleFollow']).use(middleware.auth()).as('users.follow')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router.post('logout', [controllers.Session, 'destroy']).use(middleware.auth())

router.get('/admin/videos', [VideoController, 'adminIndex']).use([middleware.auth(), middleware.admin()]).as('videos.admin')
router.get('/videos', [VideoController, 'index']).as('videos.index')
router.get('/videos/create', [VideoController, 'create']).use(middleware.auth()).as('videos.create')
router.post('/videos', [VideoController, 'store']).use(middleware.auth()).as('videos.store')
router.get('/videos/:id', [VideoController, 'show']).as('videos.show')
router.post('/videos/:id/like', [VideoController, 'toggleLike']).use(middleware.auth()).as('videos.like')
router.delete('/videos/:id', [VideoController, 'destroy']).use(middleware.auth()).as('videos.destroy')

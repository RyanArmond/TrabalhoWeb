import Alpine from 'alpinejs'

Alpine.data('alert', function () {
  return {
    isVisible: false,
    dismiss() {
      this.isVisible = false
    },
    init() {
      setTimeout(() => {
        this.isVisible = true
      }, 80)
      setTimeout(() => {
        this.dismiss()
      }, 5000)
    },
  }
})

Alpine.data('themeToggle', function () {
  return {
    theme: 'light',
    init() {
      this.theme = this.$el.dataset.initialTheme || 'light'
    },
    toggle() {
      const next = this.theme === 'dark' ? 'light' : 'dark'
      this.theme = next
      document.documentElement.setAttribute('data-theme', next)
      document.cookie = `app_theme=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    },
  }
})

Alpine.data('likeButton', function (initialLiked = false, initialCount = 0) {
  return {
    liked: Boolean(initialLiked),
    count: Number(initialCount),
    animating: false,
    loading: false,
    async toggle(event) {
      if (this.loading) return
      const form = event.target
      this.loading = true

      try {
        const res = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        })

        if (res.ok) {
          const data = await res.json()
          this.liked = Boolean(data.liked)
          this.count = Number(data.likesCount)

          if (this.liked) {
            this.animating = false
            requestAnimationFrame(() => {
              this.animating = true
              setTimeout(() => {
                this.animating = false
              }, 380)
            })
          }
        }
      } finally {
        this.loading = false
      }
    },
  }
})

Alpine.data('signupForm', function () {
  return {
    submitting: false,
    password: '',
    passwordConfirmation: '',
    formatPhone(e) {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 11)
      if (digits.length > 7) {
        e.target.value = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
      } else if (digits.length > 2) {
        e.target.value = `(${digits.slice(0, 2)}) ${digits.slice(2)}`
      } else if (digits.length > 0) {
        e.target.value = `(${digits}`
      } else {
        e.target.value = ''
      }
    },
    handleSubmit(e) {
      if (this.password !== this.passwordConfirmation) {
        e.preventDefault()
        return
      }
      this.submitting = true
    },
  }
})

Alpine.data(
  'productSearch',
  function (initialType = 'video', suggestUrl = '/products/suggest', videosUrl = '/videos') {
    return {
      searchType: initialType,
      suggestions: [],
      videosUrl,
      async fetchProductSuggestions(value) {
        if (this.searchType !== 'product' || value.trim().length < 1) {
          this.suggestions = []
          return
        }
        try {
          const params = new URLSearchParams({ q: value.trim() })
          const res = await fetch(`${suggestUrl}?${params.toString()}`)
          if (res.ok) {
            this.suggestions = await res.json()
          }
        } catch {
          this.suggestions = []
        }
      },
    }
  }
)

Alpine.data(
  'videoProductForm',
  function (suggestUrl = '/products/suggest', byModelUrl = '/products/by-model-number') {
    return {
      hasProduct: false,
      productId: '',
      modelNumber: '',
      modelNumberFound: false,
      category: '',
      brand: '',
      model: '',
      specifications: '',
      suggestions: [],
      init() {
        if (!this.$el.dataset.initial) return
        try {
          const initial = JSON.parse(this.$el.dataset.initial)
          this.hasProduct = Boolean(initial.hasProduct)
          this.productId = initial.productId || ''
          this.modelNumber = initial.modelNumber || ''
          this.modelNumberFound = Boolean(initial.modelNumberFound)
          this.category = initial.category || ''
          this.brand = initial.brand || ''
          this.model = initial.model || ''
          this.specifications = initial.specifications || ''
        } catch {}
      },
      async lookupByModelNumber() {
        this.modelNumberFound = false
        const code = this.modelNumber.trim()
        if (code.length < 2) return
        try {
          const res = await fetch(`${byModelUrl}?modelNumber=${encodeURIComponent(code)}`)
          if (res.ok) {
            const data = await res.json()
            if (data.found && data.product) {
              this.selectProduct(data.product)
              this.modelNumberFound = true
            }
          }
        } catch {}
      },
      async fetchSuggestions() {
        this.productId = ''
        this.modelNumberFound = false
        if (!this.category && this.brand.trim().length < 1 && this.model.trim().length < 1) {
          this.suggestions = []
          return
        }
        const params = new URLSearchParams()
        if (this.category) params.append('category', this.category)
        if (this.brand.trim()) params.append('brand', this.brand.trim())
        if (this.model.trim()) params.append('model', this.model.trim())
        try {
          const res = await fetch(`${suggestUrl}?${params.toString()}`)
          if (res.ok) {
            this.suggestions = await res.json()
          }
        } catch {
          this.suggestions = []
        }
      },
      selectProduct(item) {
        this.productId = item.id
        this.modelNumber = item.modelNumber || this.modelNumber
        this.category = item.category
        this.brand = item.brand
        this.model = item.model
        this.specifications = item.specifications || ''
        this.suggestions = []
      },
    }
  }
)

Alpine.data('videoFeed', function () {
  return {
    observer: null,
    init() {
      const videos = this.$el.querySelectorAll('.feed-video')
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting && !entry.target.paused) {
              entry.target.pause()
            }
          })
        },
        { threshold: 0.6 }
      )
      videos.forEach((video) => this.observer.observe(video))
    },
    destroy() {
      this.observer?.disconnect()
    },
  }
})

Alpine.start()

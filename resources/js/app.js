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
    csrf: '',
    panelOpen: false,
    descExpanded: false,
    activeVideoId: null,
    activeVideo: null,
    comments: [],
    counts: {},
    loadingComments: false,
    newComment: '',
    submittingComment: false,
    commentError: '',

    init() {
      this.csrf = this.$el.dataset.csrf || ''

      const videos = this.$el.querySelectorAll('.feed-video')
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const video = entry.target

            if (entry.isIntersecting) {
              this.playVideo(video)
              if (this.panelOpen) {
                const videoId = Number(video.dataset.videoId)
                if (videoId && videoId !== this.activeVideoId) {
                  this.loadComments(videoId)
                }
              }
            } else if (!video.paused) {
              video.pause()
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

    playVideo(video) {
      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          video.muted = true
          video.play().catch(() => {})
        })
      }
    },

    getCount(videoId, initialCount) {
      return this.counts[videoId] !== undefined ? this.counts[videoId] : initialCount
    },

    toggleComments(videoId) {
      if (this.panelOpen && this.activeVideoId === videoId) {
        this.closeComments()
        return
      }
      this.panelOpen = true
      this.loadComments(videoId)
    },

    closeComments() {
      this.descExpanded = false
      this.panelOpen = false
      this.activeVideoId = null
      this.commentError = ''
    },

    async loadComments(videoId) {
      this.descExpanded = false
      this.activeVideoId = videoId
      this.loadingComments = true
      this.commentError = ''

      try {
        const res = await fetch(`/videos/${videoId}/comments`, {
          headers: { Accept: 'application/json' },
        })
        if (this.activeVideoId !== videoId) return
        if (res.ok) {
          const data = await res.json()
          if (this.activeVideoId !== videoId) return
          this.activeVideo = data.video
          this.comments = data.comments
          this.counts[videoId] = data.comments.length
        }
      } catch {
        if (this.activeVideoId === videoId) {
          this.commentError = 'Não foi possível carregar os comentários.'
        }
      } finally {
        if (this.activeVideoId === videoId) {
          this.loadingComments = false
        }
      }
    },

    async submitComment() {
      const body = this.newComment.trim()
      if (!body || !this.activeVideoId || this.submittingComment) return

      this.submittingComment = true
      this.commentError = ''

      try {
        const res = await fetch(`/videos/${this.activeVideoId}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-CSRF-TOKEN': this.csrf,
          },
          body: JSON.stringify({ body }),
        })

        if (res.ok) {
          const data = await res.json()
          this.comments.unshift(data.comment)
          this.counts[this.activeVideoId] = data.commentsCount
          this.newComment = ''
        } else {
          const err = await res.json().catch(() => ({}))
          this.commentError = err?.errors?.[0]?.message || 'Erro ao enviar comentário.'
        }
      } catch {
        this.commentError = 'Erro de conexão ao enviar comentário.'
      } finally {
        this.submittingComment = false
      }
    },

    async deleteComment(commentId) {
      if (!confirm('Deseja excluir este comentário?')) return

      try {
        const res = await fetch(`/comments/${commentId}`, {
          method: 'DELETE',
          headers: {
            'Accept': 'application/json',
            'X-CSRF-TOKEN': this.csrf,
          },
        })

        if (res.ok) {
          const data = await res.json()
          this.comments = this.comments.filter((c) => c.id !== commentId)
          this.counts[data.videoId] = data.commentsCount
        }
      } catch {}
    },

    hasLongDescription() {
      const desc = this.activeVideo?.description || ''
      return desc.length > 120 || desc.split('\n').length > 3
    },
  }
})

Alpine.data('videoPlayer', function () {
  return {
    paused: true,
    muted: false,
    progress: 0,
    currentTime: '0:00',
    duration: '0:00',

    init() {
      const video = this.$refs.video
      if (!video) return
      this.paused = video.paused
      this.muted = video.muted
    },

    togglePlay() {
      const video = this.$refs.video
      if (!video) return
      if (video.paused) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    },

    toggleMute() {
      const video = this.$refs.video
      if (!video) return
      video.muted = !video.muted
    },

    onTimeUpdate() {
      const video = this.$refs.video
      if (!video || !Number.isFinite(video.duration) || !video.duration) return
      this.progress = (video.currentTime / video.duration) * 100
      this.currentTime = this.formatTime(video.currentTime)
      this.duration = this.formatTime(video.duration)
    },

    onLoadedMetadata() {
      const video = this.$refs.video
      if (!video || !Number.isFinite(video.duration) || !video.duration) return
      this.duration = this.formatTime(video.duration)
    },

    seek(event) {
      const video = this.$refs.video
      const bar = this.$refs.progressBar
      if (!video || !bar || !Number.isFinite(video.duration) || !video.duration) return
      const rect = bar.getBoundingClientRect()
      const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
      video.currentTime = percent * video.duration
      this.progress = percent * 100
      this.currentTime = this.formatTime(video.currentTime)
    },

    formatTime(seconds) {
      const mins = Math.floor(seconds / 60)
      const secs = Math.floor(seconds % 60)
      return `${mins}:${secs.toString().padStart(2, '0')}`
    },
  }
})

Alpine.start()

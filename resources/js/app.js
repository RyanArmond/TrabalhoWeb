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
            Accept: 'application/json',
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

Alpine.start()

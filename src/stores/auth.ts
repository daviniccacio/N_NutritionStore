import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

const DEMO_SESSION_KEY = 'nutrition_admin_demo_auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | { email: string } | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  async function init() {
    if (initialized.value) return

    if (!isSupabaseConfigured || !supabase) {
      const demoEmail = localStorage.getItem(DEMO_SESSION_KEY)
      user.value = demoEmail ? { email: demoEmail } : null
      initialized.value = true
      return
    }

    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })

    initialized.value = true
  }

  async function signIn(email: string, password: string) {
    loading.value = true
    try {
      if (!isSupabaseConfigured || !supabase) {
        if (!email.trim() || password.length < 4) {
          throw new Error('Informe um e-mail e uma senha de pelo menos 4 caracteres.')
        }
        localStorage.setItem(DEMO_SESSION_KEY, email.trim())
        user.value = { email: email.trim() }
        return
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
      user.value = data.user
    } finally {
      loading.value = false
    }
  }

  async function signOut() {
    if (!isSupabaseConfigured || !supabase) {
      localStorage.removeItem(DEMO_SESSION_KEY)
      user.value = null
      return
    }

    await supabase.auth.signOut()
    user.value = null
  }

  return {
    user,
    initialized,
    loading,
    init,
    signIn,
    signOut,
  }
})
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Lock } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { isSupabaseConfigured } from '@/lib/supabase'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const errorMsg = ref('')

async function handleSubmit() {
  errorMsg.value = ''
  try {
    await auth.signIn(email.value, password.value)
    router.push('/admin')
  } catch (err: any) {
    errorMsg.value = err?.message || 'Não foi possível entrar. Verifique e-mail e senha.'
  }
}
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center bg-stone-100 px-5">
    <div class="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-600 text-white">
          <Lock class="h-5 w-5" />
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-stone-900">Acesso do Gerente</h1>
          <p class="text-xs text-stone-500">Nutrition Suplementos · Painel Administrativo</p>
        </div>
      </div>

      <div
        v-if="!isSupabaseConfigured"
        class="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
      >
        <strong>Modo local ativo:</strong> o <code>.env</code> do Supabase ainda não foi preenchido. Digite qualquer e-mail e uma senha (mín. 4 caracteres) para testar o painel.
      </div>

      <form class="mt-6 space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="mb-1 block text-xs font-bold text-stone-700">E-mail</label>
          <input
            v-model="email"
            type="email"
            required
            placeholder="gerente@nutritionsuplementos.com"
            class="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label class="mb-1 block text-xs font-bold text-stone-700">Senha</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="••••••••"
            class="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <p v-if="errorMsg" class="text-xs font-semibold text-red-600">{{ errorMsg }}</p>

        <button
          type="submit"
          :disabled="auth.loading"
          class="w-full rounded-full bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {{ auth.loading ? 'Entrando...' : 'Entrar no painel' }}
        </button>
      </form>

      <div class="mt-6 text-center">
        <router-link to="/" class="text-xs font-semibold text-stone-500 hover:text-stone-900">
          ← Voltar para a vitrine da loja
        </router-link>
      </div>
    </div>
  </main>
</template>
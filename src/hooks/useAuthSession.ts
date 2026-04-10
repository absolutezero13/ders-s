import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'

import {
  ensureProfileRow,
  getCurrentSession,
  getProfileFromSession,
  isSupabaseConfigured,
  signInWithRole,
  signOutFromSupabase,
  signUpTeacher,
} from '../lib/supabase'
import {
  AuthMode,
  UserRole,
  type AuthFormState,
  type Profile,
} from '../types'

const GUEST_STATUS = 'Misafir modundasınız. Giriş yapmadan kullanabilirsiniz.'
const GUEST_CONTINUE_STATUS = 'Misafir modunda devam ediyorsunuz. Programı kullanabilir ve yazdırabilirsiniz.'

const EMPTY_AUTH_FORM: AuthFormState = {
  fullName: '',
  identity: '',
  password: '',
}

export function useAuthSession() {
  const [statusText, setStatusText] = useState(GUEST_STATUS)
  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>(AuthMode.SignIn)
  const [authRole, setAuthRole] = useState<UserRole>(UserRole.Teacher)
  const [authForm, setAuthForm] = useState<AuthFormState>(EMPTY_AUTH_FORM)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authSuccess, setAuthSuccess] = useState('')

  const resetAuthForm = useCallback(() => {
    setAuthForm(EMPTY_AUTH_FORM)
    setAuthError('')
    setAuthSuccess('')
  }, [])

  const bootstrapAuthState = useCallback(async (sessionOverride?: Session | null) => {
    if (!isSupabaseConfigured()) {
      setCurrentSession(null)
      setCurrentProfile(null)
      setStatusText(GUEST_STATUS)
      return null
    }

    const activeSession = sessionOverride === undefined ? await getCurrentSession() : sessionOverride
    setCurrentSession(activeSession)

    if (!activeSession?.user) {
      setCurrentProfile(null)
      setStatusText(GUEST_STATUS)
      return null
    }

    const fetchedProfile = await getProfileFromSession(activeSession)

    if (!fetchedProfile) {
      setCurrentProfile(null)
      setStatusText(GUEST_STATUS)
      return null
    }

    const ensuredProfile = await ensureProfileRow(activeSession, fetchedProfile)
    setCurrentProfile(ensuredProfile)
    setStatusText(
      `${ensuredProfile.full_name || ensuredProfile.email || 'Kullanıcı'} olarak giriş yaptınız. Rol: ${
        ensuredProfile.role === UserRole.Teacher ? 'Öğretmen' : 'Öğrenci'
      }.`,
    )

    return {
      session: activeSession,
      profile: ensuredProfile,
    }
  }, [])

  useEffect(() => {
    void bootstrapAuthState()
  }, [bootstrapAuthState])

  const openAuthModal = useCallback((mode: AuthMode) => {
    setAuthMode(mode)
    setAuthRole(UserRole.Teacher)
    resetAuthForm()
    setAuthModalOpen(true)
  }, [resetAuthForm])

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false)
    resetAuthForm()
  }, [resetAuthForm])

  const continueAsGuest = useCallback(() => {
    setAuthModalOpen(false)
    setStatusText(GUEST_CONTINUE_STATUS)
  }, [])

  const submitAuth = useCallback(async () => {
    setAuthError('')
    setAuthSuccess('')

    if (!authForm.identity || !authForm.password) {
      setAuthError(authRole === UserRole.Student ? 'Kullanıcı adı ve şifre zorunludur.' : 'E-posta ve şifre zorunludur.')
      return null
    }

    if (authMode === AuthMode.SignUp && !authForm.fullName) {
      setAuthError('Ad soyad zorunludur.')
      return null
    }

    setAuthBusy(true)

    try {
      if (authMode === AuthMode.SignUp) {
        await signUpTeacher(authForm.fullName, authForm.identity, authForm.password)
        setAuthSuccess('Öğretmen hesabı oluşturuldu. E-posta doğrulaması açıksa mailinizi kontrol edin.')
        return null
      }

      const session = await signInWithRole(authRole, authForm.identity, authForm.password)

      if (!session?.user) {
        setAuthError('Giriş başarılı görünüyor ancak oturum açılamadı. Tekrar deneyin.')
        return null
      }

      setAuthModalOpen(false)
      resetAuthForm()
      return bootstrapAuthState(session)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'İşlem sırasında beklenmeyen bir hata oluştu.')
      return null
    } finally {
      setAuthBusy(false)
    }
  }, [authForm.fullName, authForm.identity, authForm.password, authMode, authRole, bootstrapAuthState, resetAuthForm])

  const signOut = useCallback(async () => {
    resetAuthForm()
    setAuthModalOpen(false)
    await signOutFromSupabase()
    await bootstrapAuthState(null)
  }, [bootstrapAuthState, resetAuthForm])

  return {
    statusText,
    setStatusText,
    currentSession,
    currentProfile,
    authModalOpen,
    authMode,
    authRole,
    authForm,
    authBusy,
    authError,
    authSuccess,
    setAuthRole,
    setAuthForm,
    closeAuthModal,
    openAuthModal,
    continueAsGuest,
    submitAuth,
    signOut,
    bootstrapAuthState,
  }
}

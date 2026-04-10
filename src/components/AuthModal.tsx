import { AuthMode, UserRole, type AuthFormState } from '../types'

interface AuthModalProps {
  open: boolean
  mode: AuthMode
  role: UserRole
  busy: boolean
  form: AuthFormState
  error: string
  success: string
  onClose: () => void
  onRoleChange: (role: UserRole) => void
  onFieldChange: (field: keyof AuthFormState, value: string) => void
  onSubmit: () => void
}

const buildIdentityCopy = (mode: AuthMode, role: UserRole) => {
  if (mode === AuthMode.SignUp) {
    return {
      title: 'Öğretmen Kaydı',
      submitLabel: 'Öğretmen Hesabı Oluştur',
      identityLabel: 'E-posta',
      identityType: 'email',
      identityPlaceholder: 'ogretmen@mail.com',
      helpText:
        'Öğretmen hesabınızı burada oluşturabilirsiniz. Öğrenci hesaplarını bir sonraki adımda öğretmen panelinden ekleyeceğiz.',
    }
  }

  if (role === UserRole.Student) {
    return {
      title: 'Giriş Yap',
      submitLabel: 'Giriş Yap',
      identityLabel: 'Kullanıcı Adı',
      identityType: 'text',
      identityPlaceholder: 'Öğretmenin verdiği kullanıcı adı',
      helpText: 'Öğrenci hesabınız varsa kullanıcı adı ve şifrenizle giriş yapabilirsiniz.',
    }
  }

  return {
    title: 'Giriş Yap',
    submitLabel: 'Giriş Yap',
    identityLabel: 'E-posta',
    identityType: 'email',
    identityPlaceholder: 'ogretmen@mail.com',
    helpText: 'Öğretmen hesabınızla giriş yapabilir veya giriş yapmadan uygulamayı kullanabilirsiniz.',
  }
}

export function AuthModal({
  open,
  mode,
  role,
  busy,
  form,
  error,
  success,
  onClose,
  onRoleChange,
  onFieldChange,
  onSubmit,
}: AuthModalProps) {
  if (!open) {
    return null
  }

  const copy = buildIdentityCopy(mode, role)

  return (
    <div
      className="auth-modal no-print"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="auth-card">
        <h3>{copy.title}</h3>

        <div className="auth-grid">
          {mode === AuthMode.SignUp ? (
            <div className="field">
              <label htmlFor="authFullName">Ad Soyad</label>
              <input
                id="authFullName"
                type="text"
                value={form.fullName}
                placeholder="Ad soyad"
                onChange={(event) => {
                  onFieldChange('fullName', event.target.value)
                }}
              />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="authRole">Rol</label>
              <select
                id="authRole"
                value={role}
                onChange={(event) => {
                  onRoleChange(event.target.value as UserRole)
                }}
              >
                <option value={UserRole.Teacher}>Öğretmen</option>
                <option value={UserRole.Student}>Öğrenci</option>
              </select>
            </div>
          )}

          <div className="field">
            <label htmlFor="authIdentity">{copy.identityLabel}</label>
            <input
              id="authIdentity"
              type={copy.identityType}
              value={form.identity}
              placeholder={copy.identityPlaceholder}
              onChange={(event) => {
                onFieldChange('identity', event.target.value)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onSubmit()
                }
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="authPassword">Şifre</label>
            <input
              id="authPassword"
              type="password"
              value={form.password}
              placeholder="En az 6 karakter"
              onChange={(event) => {
                onFieldChange('password', event.target.value)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onSubmit()
                }
              }}
            />
          </div>
        </div>

        <div className="auth-help">{copy.helpText}</div>
        <div className="auth-error">{error}</div>
        <div className="auth-success">{success}</div>

        <div className="actions" style={{ marginTop: 12 }}>
          <button type="button" className="light" onClick={onClose}>
            Kapat
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={onSubmit}
          >
            {busy ? 'İşleniyor...' : copy.submitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

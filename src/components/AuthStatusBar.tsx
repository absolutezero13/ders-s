interface AuthStatusBarProps {
  statusText: string
  isAuthenticated: boolean
  onSignIn: () => void
  onSignUp: () => void
  onContinueAsGuest: () => void
  onSignOut: () => void
}

export function AuthStatusBar({
  statusText,
  isAuthenticated,
  onSignIn,
  onSignUp,
  onContinueAsGuest,
  onSignOut,
}: AuthStatusBarProps) {
  return (
    <div className="auth-shell no-print">
      <div className="auth-meta">
        <div className="auth-title">Hesap ve Bulut Kayıt</div>
        <div className="auth-status">{statusText}</div>
      </div>

      <div className="auth-actions">
        {isAuthenticated ? (
          <button type="button" className="light" onClick={onSignOut}>
            Çıkış Yap
          </button>
        ) : (
          <>
            <button type="button" className="light" onClick={onSignIn}>
              Giriş Yap
            </button>
            <button type="button" className="secondary" onClick={onSignUp}>
              Öğretmen Kaydı
            </button>
            <button type="button" className="primary" onClick={onContinueAsGuest}>
              Giriş Yapmadan Devam Et
            </button>
          </>
        )}
      </div>
    </div>
  )
}

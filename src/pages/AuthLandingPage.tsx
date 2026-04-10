import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Link,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import LoginRoundedIcon from '@mui/icons-material/LoginRounded'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded'

import { AuthMode, UserRole, type AuthFormState } from '../types'

interface AuthLandingPageProps {
  role: UserRole
  mode: AuthMode
  form: AuthFormState
  busy: boolean
  error: string
  success: string
  onRoleChange: (role: UserRole) => void
  onModeChange: (mode: AuthMode) => void
  onFieldChange: (field: keyof AuthFormState, value: string) => void
  onSubmit: () => void
  onContinueAsGuest: () => void
}

const getIdentityCopy = (mode: AuthMode, role: UserRole) => {
  if (mode === AuthMode.SignUp) {
    return {
      title: 'Öğretmen hesabı oluştur',
      subtitle: 'Öğretmen hesabınızı oluşturun. Öğrenci hesaplarını içeriden yönetebileceksiniz.',
      identityLabel: 'E-posta',
      identityType: 'email',
      identityPlaceholder: 'ogretmen@mail.com',
      submitLabel: 'Kayıt Ol',
    }
  }

  if (role === UserRole.Student) {
    return {
      title: 'Öğrenci girişi',
      subtitle: 'Öğretmeninizin verdiği kullanıcı adı ve şifre ile giriş yapın.',
      identityLabel: 'Kullanıcı Adı',
      identityType: 'text',
      identityPlaceholder: 'kullaniciadi',
      submitLabel: 'Giriş Yap',
    }
  }

  return {
    title: 'Öğretmen girişi',
    subtitle: 'Öğretmen hesabınızla giriş yapın veya yeni hesap oluşturun.',
    identityLabel: 'E-posta',
    identityType: 'email',
    identityPlaceholder: 'ogretmen@mail.com',
    submitLabel: 'Giriş Yap',
  }
}

export function AuthLandingPage({
  role,
  mode,
  form,
  busy,
  error,
  success,
  onRoleChange,
  onModeChange,
  onFieldChange,
  onSubmit,
  onContinueAsGuest,
}: AuthLandingPageProps) {
  const copy = getIdentityCopy(mode, role)
  const isTeacher = role === UserRole.Teacher
  const showTeacherModeToggle = isTeacher

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 4,
        background:
          'radial-gradient(circle at top left, rgba(37, 99, 235, 0.18), transparent 24%), radial-gradient(circle at bottom right, rgba(124, 58, 237, 0.14), transparent 22%), linear-gradient(180deg, #f8fbff 0%, #eef3fb 100%)',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 980, overflow: 'hidden', borderRadius: 6 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' } }}>
          <Box
            sx={{
              p: { xs: 4, md: 5 },
              color: 'common.white',
              background: 'linear-gradient(160deg, #0f172a 0%, #1d4ed8 52%, #60a5fa 100%)',
            }}
          >
            <Chip
              label="Ders Çalışma Programı"
              sx={{
                mb: 3,
                color: 'common.white',
                bgcolor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            />

            <Typography variant="h3" sx={{ mb: 2, fontSize: { xs: 34, md: 42 }, lineHeight: 1.05 }}>
              Tek giriş ekranı, tüm akış buradan başlar.
            </Typography>

            <Typography sx={{ mb: 4, color: 'rgba(255,255,255,0.82)', maxWidth: 480 }}>
              Öğretmen veya öğrenci olarak giriş yapın. İsterseniz misafir olarak devam edip programı yerelde oluşturmaya hemen başlayabilirsiniz.
            </Typography>

            <Stack spacing={1.5}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <SchoolRoundedIcon fontSize="small" />
                <Typography>Öğretmen hesapları öğrenci, program ve analiz yönetebilir.</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <PersonOutlineRoundedIcon fontSize="small" />
                <Typography>Öğrenciler kaydedilmiş programlarını açıp yazdırabilir.</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <LoginRoundedIcon fontSize="small" />
                <Typography>Misafir kullanım giriş gerektirmez, taslaklar cihazda tutulur.</Typography>
              </Box>
            </Stack>
          </Box>

          <CardContent sx={{ p: { xs: 3, md: 5 } }}>
            <Stack spacing={3}>
              <Box>
                <Typography variant="h5" sx={{ mb: 1 }}>
                  Giriş
                </Typography>
                <Typography color="text.secondary">Rolünüzü seçin ve devam edin.</Typography>
              </Box>

              <ToggleButtonGroup
                exclusive
                value={role}
                fullWidth
                onChange={(_, nextRole) => {
                  if (nextRole) {
                    onRoleChange(nextRole as UserRole)
                    if (nextRole === UserRole.Student) {
                      onModeChange(AuthMode.SignIn)
                    }
                  }
                }}
              >
                <ToggleButton value={UserRole.Teacher}>Öğretmen</ToggleButton>
                <ToggleButton value={UserRole.Student}>Öğrenci</ToggleButton>
              </ToggleButtonGroup>

              {showTeacherModeToggle ? (
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {mode === AuthMode.SignUp ? 'Yeni hesap oluşturuyorsunuz.' : 'Mevcut hesabınızla giriş yapıyorsunuz.'}
                  </Typography>
                  <Link
                    component="button"
                    type="button"
                    underline="hover"
                    onClick={() => onModeChange(mode === AuthMode.SignUp ? AuthMode.SignIn : AuthMode.SignUp)}
                  >
                    {mode === AuthMode.SignUp ? 'Zaten hesabım var' : 'Öğretmen hesabı oluştur'}
                  </Link>
                </Box>
              ) : null}

              <Divider />

              <Box>
                <Typography variant="h6" sx={{ mb: 0.75 }}>
                  {copy.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {copy.subtitle}
                </Typography>
              </Box>

              <Stack spacing={2}>
                {mode === AuthMode.SignUp ? (
                  <TextField
                    label="Ad Soyad"
                    value={form.fullName}
                    onChange={(event) => onFieldChange('fullName', event.target.value)}
                    fullWidth
                  />
                ) : null}

                <TextField
                  label={copy.identityLabel}
                  type={copy.identityType}
                  value={form.identity}
                  placeholder={copy.identityPlaceholder}
                  onChange={(event) => onFieldChange('identity', event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      onSubmit()
                    }
                  }}
                  fullWidth
                />

                <TextField
                  label="Şifre"
                  type="password"
                  value={form.password}
                  placeholder="En az 6 karakter"
                  onChange={(event) => onFieldChange('password', event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      onSubmit()
                    }
                  }}
                  fullWidth
                />
              </Stack>

              {error ? <Alert severity="error">{error}</Alert> : null}
              {success ? <Alert severity="success">{success}</Alert> : null}

              <Button
                size="large"
                variant="contained"
                onClick={onSubmit}
                disabled={busy}
                startIcon={<LoginRoundedIcon />}
              >
                {busy ? 'İşleniyor...' : copy.submitLabel}
              </Button>

              <Box sx={{ textAlign: 'center' }}>
                <Button variant="text" size="small" onClick={onContinueAsGuest}>
                  Misafir olarak devam et
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Box>
      </Card>
    </Box>
  )
}

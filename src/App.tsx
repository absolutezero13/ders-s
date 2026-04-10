import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material'
import AnalyticsRoundedIcon from '@mui/icons-material/AnalyticsRounded'
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import SaveRoundedIcon from '@mui/icons-material/SaveRounded'
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded'
import { useState } from 'react'

import './App.css'
import { CalendarModal } from './components/CalendarModal'
import { StudentToolsPanel } from './components/StudentToolsPanel'
import { TeacherToolsPanel } from './components/TeacherToolsPanel'
import { useAuthSession } from './hooks/useAuthSession'
import { usePrintFlow } from './hooks/usePrintFlow'
import { useProgramDraft } from './hooks/useProgramDraft'
import { useWorkspace } from './hooks/useWorkspace'
import { AuthLandingPage } from './pages/AuthLandingPage'
import { AnalysisPage } from './pages/AnalysisPage'
import { EditorPage } from './pages/EditorPage'
import { PrintPage } from './pages/PrintPage'
import { SetupPage } from './pages/SetupPage'
import { AppStep, UserRole } from './types'

const getStepLabel = (step: AppStep) => {
  switch (step) {
    case AppStep.Setup:
      return 'Kurulum'
    case AppStep.Editor:
      return 'Editör'
    case AppStep.Print:
      return 'Yazdır'
    case AppStep.Analysis:
      return 'Analiz'
    default:
      return ''
  }
}

function App() {
  const draft = useProgramDraft()
  const [step, setStep] = useState<AppStep>(draft.initialStep)

  const auth = useAuthSession()
  const workspace = useWorkspace({
    currentProfile: auth.currentProfile,
    currentSession: auth.currentSession,
    draft: draft.draft,
    setDraft: draft.setDraft,
    hydrateDraft: draft.hydrateDraft,
    setStatusText: auth.setStatusText,
    setStep,
  })
  const printFlow = usePrintFlow({ step, setStep })

  const showRoleTools = auth.currentProfile?.role === UserRole.Student
    || (auth.currentProfile?.role === UserRole.Teacher && step === AppStep.Setup)
  const showTeacherStudentPicker = auth.currentProfile?.role === UserRole.Teacher
  const currentRole = auth.currentProfile?.role ?? null
  const canEnterApp = auth.hasGuestAccess || Boolean(auth.currentProfile)

  const handleGoNext = () => {
    if (!draft.proceedToEditor()) {
      return
    }

    workspace.clearProgramFeedback()
    setStep(AppStep.Editor)
  }

  const handleGoBack = () => {
    if (currentRole === UserRole.Student) {
      return
    }

    setStep(AppStep.Setup)
  }

  const handleResetAll = () => {
    draft.resetDraft()
    workspace.resetWorkspaceState()
    setStep(AppStep.Setup)
    auth.setStatusText(
      auth.currentProfile
        ? `${auth.currentProfile.full_name || auth.currentProfile.email || 'Hesap'} hesabı açık. Yeni taslak oluşturabilirsiniz.`
        : 'Misafir modunda devam ediyorsunuz. Programı kullanabilir ve yazdırabilirsiniz.',
    )
  }

  if (!auth.authReady) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (!canEnterApp) {
    return (
      <AuthLandingPage
        role={auth.authRole}
        mode={auth.authMode}
        form={auth.authForm}
        busy={auth.authBusy}
        error={auth.authError}
        success={auth.authSuccess}
        onRoleChange={auth.setAuthRole}
        onModeChange={auth.changeAuthMode}
        onFieldChange={(field, value) => auth.setAuthForm((current) => ({ ...current, [field]: value }))}
        onSubmit={() => {
          void auth.submitAuth()
        }}
        onContinueAsGuest={auth.continueAsGuest}
      />
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ backdropFilter: 'blur(14px)', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 2, minHeight: 80 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 0 }}>
            <Box sx={{ width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: 3, bgcolor: 'primary.main', color: 'common.white' }}>
              <SchoolRoundedIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ lineHeight: 1.1 }}>Ders Çalışma Programı</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {draft.draft.schoolName || 'Program oluştur, kaydet, analiz et, yazdır'}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Chip label={getStepLabel(step)} color="primary" variant="outlined" />
            <Chip label={auth.currentProfile ? (currentRole === UserRole.Teacher ? 'Öğretmen' : 'Öğrenci') : 'Misafir'} />
            {auth.currentProfile ? <Chip label={auth.currentProfile.full_name || auth.currentProfile.email || 'Kullanıcı'} variant="outlined" /> : null}
            <Button
              color="inherit"
              variant="text"
              startIcon={<LogoutRoundedIcon />}
              onClick={() => {
                if (auth.currentProfile) {
                  void auth.signOut()
                } else {
                  auth.leaveGuestMode()
                }
              }}
            >
              {auth.currentProfile ? 'Çıkış Yap' : 'Girişe Dön'}
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} sx={{ py: 4 }}>
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 4 }}>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, justifyContent: 'space-between', gap: 1.5 }}>
              <Box>
                <Typography variant="h4" sx={{ mb: 0.75, fontSize: { xs: 28, md: 36 } }}>
                  {step === AppStep.Setup ? 'Kurulum ve giriş sonrası ana akış' : getStepLabel(step)}
                </Typography>
                <Typography color="text.secondary">
                  {currentRole === UserRole.Teacher
                    ? 'Öğrencilerinizi seçip program oluşturabilir, kaydedebilir ve analiz ekranına geçebilirsiniz.'
                    : currentRole === UserRole.Student
                      ? 'Kaydedilmiş programlarınızı açabilir, inceleyebilir ve yazdırabilirsiniz.'
                      : 'Misafir akışında programlar yerel taslak olarak tutulur.'}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {step !== AppStep.Analysis && currentRole === UserRole.Teacher ? (
                  <Button variant="outlined" startIcon={<AnalyticsRoundedIcon />} onClick={() => { void workspace.openAnalysis(step) }}>
                    Analize Git
                  </Button>
                ) : null}
                {step === AppStep.Editor && currentRole !== UserRole.Student ? (
                  <Button variant="outlined" startIcon={<SaveRoundedIcon />} onClick={() => { void workspace.saveProgram() }}>
                    Programı Kaydet
                  </Button>
                ) : null}
                {step === AppStep.Setup ? (
                  <Button variant="text" startIcon={<AutoAwesomeRoundedIcon />} onClick={handleResetAll}>
                    Yeni Taslak
                  </Button>
                ) : null}
              </Box>
            </Box>
          </Paper>

          <Alert severity="info">{auth.statusText}</Alert>

          {step === AppStep.Setup ? (
            <SetupPage
              draft={draft.draft}
              setDraft={draft.setDraft}
              setupError={draft.setupError}
              showTeacherStudentPicker={showTeacherStudentPicker}
              linkedStudents={workspace.linkedStudents}
              selectedStudentId={workspace.selectedStudentId}
              showSelectedStudentPrograms={workspace.showSelectedStudentPrograms}
              sortedTeacherPrograms={workspace.sortedTeacherPrograms}
              onGoNext={handleGoNext}
              onOpenCalendar={draft.openCalendar}
              onTeacherStudentChange={(studentId) => {
                void workspace.changeTeacherStudent(studentId)
              }}
              onToggleSelectedStudentPrograms={() => {
                void workspace.toggleSelectedStudentPrograms()
              }}
              onOpenAnalysis={() => {
                void workspace.openAnalysis(AppStep.Setup)
              }}
              onDeleteSelectedStudent={() => {
                void workspace.deleteSelectedStudent()
              }}
              onOpenTeacherProgram={workspace.openTeacherProgram}
              onEditTeacherProgram={workspace.editTeacherProgram}
            />
          ) : null}

          {showRoleTools ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: auth.currentProfile?.role === UserRole.Teacher ? '1fr' : '1fr' }, gap: 3 }}>
              {auth.currentProfile?.role === UserRole.Teacher && step === AppStep.Setup ? (
                <TeacherToolsPanel
                  linkedStudents={workspace.linkedStudents}
                  sortedTeacherPrograms={workspace.sortedTeacherPrograms}
                  managedStudentForm={workspace.managedStudentForm}
                  managedStudentMessage={workspace.managedStudentMessage}
                  setManagedStudentForm={workspace.setManagedStudentForm}
                  onCreateManagedStudent={() => {
                    void workspace.createManagedStudent()
                  }}
                  onOpenTeacherProgram={workspace.openTeacherProgram}
                  onEditTeacherProgram={workspace.editTeacherProgram}
                  onDeleteProgram={(programId) => {
                    void workspace.deleteProgram(programId)
                  }}
                  getStudentUsernameFromEmail={workspace.getStudentUsernameFromEmail}
                />
              ) : null}

              {auth.currentProfile?.role === UserRole.Student ? (
                <StudentToolsPanel
                  currentProfile={auth.currentProfile}
                  linkedTeachers={workspace.linkedTeachers}
                  sortedStudentPrograms={workspace.sortedStudentPrograms}
                  onOpenStudentProgram={workspace.openStudentProgram}
                  onDeleteProgram={(programId) => {
                    void workspace.deleteProgram(programId)
                  }}
                  getStudentUsernameFromEmail={workspace.getStudentUsernameFromEmail}
                />
              ) : null}
            </Box>
          ) : null}

          {step === AppStep.Editor ? (
            <EditorPage
              draft={draft.draft}
              setDraft={draft.setDraft}
              lessons={draft.lessons}
              weeklySummary={draft.weeklySummary}
              questionTrackerRows={draft.questionTrackerRows}
              saveFeedback={workspace.saveFeedback}
              currentRole={currentRole}
              onGoBack={handleGoBack}
              onOpenAnalysis={() => {
                void workspace.openAnalysis(AppStep.Editor)
              }}
              onSaveProgram={() => {
                void workspace.saveProgram()
              }}
              onPrintProgram={printFlow.openProgramPrintView}
              onRowChange={draft.updateRow}
              onAddRow={draft.addRow}
              onRemoveRow={draft.removeRow}
            />
          ) : null}

          {step === AppStep.Print ? (
            <PrintPage
              draft={draft.draft}
              weeklySummary={draft.weeklySummary}
              questionTrackerRows={draft.questionTrackerRows}
              saveFeedback={workspace.saveFeedback}
              currentRole={currentRole}
              onEdit={() => setStep(AppStep.Editor)}
              onSaveProgram={() => {
                void workspace.saveProgram()
              }}
              onPrint={printFlow.queueProgramPrint}
              onReset={handleResetAll}
            />
          ) : null}

          {step === AppStep.Analysis ? (
            <AnalysisPage
              student={workspace.selectedStudent}
              programCount={workspace.teacherPrograms.length}
              lessons={workspace.analysisLessons}
              selectedLesson={workspace.analysisSelectedLesson}
              emptyMessage={workspace.analysisEmptyMessage}
              analysisReturnStep={workspace.analysisReturnStep}
              onLessonChange={workspace.setAnalysisSelectedLesson}
              onToggleCompleted={workspace.toggleTopicCompletion}
              onSaveAnalysis={() => {
                void workspace.saveAnalysis()
              }}
              onPrintAnalysis={printFlow.queueAnalysisPrint}
              onBack={setStep}
            />
          ) : null}
        </Box>
      </Container>

      <CalendarModal
        open={draft.calendarOpen}
        start={draft.calendarRange.start}
        end={draft.calendarRange.end}
        onClose={() => draft.setCalendarOpen(false)}
        onStartChange={(value) => draft.setCalendarRange((current) => ({ ...current, start: value }))}
        onEndChange={(value) => draft.setCalendarRange((current) => ({ ...current, end: value }))}
        onApply={draft.applyDateRange}
      />
    </Box>
  )
}

export default App

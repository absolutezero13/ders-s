import { useState } from 'react'

import './App.css'
import { AppTopBar } from './components/AppTopBar'
import { AuthModal } from './components/AuthModal'
import { AuthStatusBar } from './components/AuthStatusBar'
import { CalendarModal } from './components/CalendarModal'
import { StudentToolsPanel } from './components/StudentToolsPanel'
import { TeacherToolsPanel } from './components/TeacherToolsPanel'
import { useAuthSession } from './hooks/useAuthSession'
import { usePrintFlow } from './hooks/usePrintFlow'
import { useProgramDraft } from './hooks/useProgramDraft'
import { useWorkspace } from './hooks/useWorkspace'
import { AnalysisPage } from './pages/AnalysisPage'
import { EditorPage } from './pages/EditorPage'
import { PrintPage } from './pages/PrintPage'
import { SetupPage } from './pages/SetupPage'
import { AppStep, AuthMode, UserRole } from './types'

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
        : 'Misafir modundasınız. Giriş yapmadan kullanabilirsiniz.',
    )
  }

  return (
    <>
      <div className="page">
        <div className="app-shell">
          <AppTopBar schoolName={draft.draft.schoolName} />

          <div className="content">
            <AuthStatusBar
              statusText={auth.statusText}
              isAuthenticated={Boolean(auth.currentProfile)}
              onSignIn={() => auth.openAuthModal(AuthMode.SignIn)}
              onSignUp={() => auth.openAuthModal(AuthMode.SignUp)}
              onContinueAsGuest={auth.continueAsGuest}
              onSignOut={() => void auth.signOut()}
            />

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
              <section className="cloud-shell no-print">
                <div className="cloud-head">
                  <h3>Hesaba Özel İşlemler</h3>
                </div>

                <div className="role-tools-grid">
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
                </div>
              </section>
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
          </div>
        </div>
      </div>

      <AuthModal
        open={auth.authModalOpen}
        mode={auth.authMode}
        role={auth.authRole}
        busy={auth.authBusy}
        form={auth.authForm}
        error={auth.authError}
        success={auth.authSuccess}
        onClose={auth.closeAuthModal}
        onRoleChange={auth.setAuthRole}
        onFieldChange={(field, value) => {
          auth.setAuthForm((current) => ({ ...current, [field]: value }))
        }}
        onSubmit={() => {
          void auth.submitAuth()
        }}
      />

      <CalendarModal
        open={draft.calendarOpen}
        start={draft.calendarRange.start}
        end={draft.calendarRange.end}
        viewDate={draft.calendarViewDate}
        onClose={() => draft.setCalendarOpen(false)}
        onMonthChange={draft.changeCalendarMonth}
        onSelectDate={draft.selectCalendarDate}
        onApply={draft.applyDateRange}
      />
    </>
  )
}

export default App

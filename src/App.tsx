import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'

import { AnalysisBoard } from './components/AnalysisBoard'
import { AuthModal } from './components/AuthModal'
import { CalendarModal } from './components/CalendarModal'
import { DayCard } from './components/DayCard'
import { ProgramsList } from './components/ProgramsList'
import { QuestionTrackerTable } from './components/QuestionTrackerTable'
import './App.css'
import { EDUCATION_LEVEL_OPTIONS, EDUCATION_LEVELS, STUDY_FIELD_OPTIONS } from './data/legacy'
import { buildDetailedTopicProgress, getTopicOverrideKey } from './lib/analysis'
import { formatDateTR } from './lib/date'
import {
  applySequentialTimesToRows,
  buildDraftDays,
  buildQuestionTrackerRows,
  buildWeeklySummary,
  clearDraftFromStorage,
  createEmptyDraft,
  createEmptyRow,
  getFirstDayTimeTemplate,
  getLessonsByDraft,
  getTopicsForLesson,
  inferEducationLevel,
  loadDraftFromStorage,
  normalizeDraft,
  persistDraftToStorage,
  sortProgramsByCoveredDates,
  validateSetupDraft,
} from './lib/program'
import {
  createManagedStudentAccount,
  deleteManagedStudent,
  deleteStudyProgram,
  ensureProfileRow,
  ensureStudentRow,
  getCurrentSession,
  getManagedStudentsFromSession,
  getProfileFromSession,
  getStudentUsernameFromEmail,
  isSupabaseConfigured,
  listStudyProgramsForStudent,
  listStudyProgramsForTeacher,
  loadLinkedTeachers,
  loadManagedStudents,
  loadTeacherTopicProgressOverrides,
  saveStudyProgram,
  saveTeacherTopicProgress,
  signInWithRole,
  signOutFromSupabase,
  signUpTeacher,
} from './lib/supabase'
import type {
  AuthFormState,
  ManagedStudent,
  ManagedStudentCreateForm,
  Profile,
  ProgramDraft,
  ProgramRecord,
  ProgramRow,
  SaveFeedback,
  TopicProgressOverride,
  UserRole,
} from './types'

type Step = 'setup' | 'editor' | 'print' | 'analysis'
type AutoPrintMode = 'program' | 'analysis' | null

const GUEST_STATUS = 'Misafir modundasınız. Giriş yapmadan kullanabilirsiniz.'
const GUEST_CONTINUE_STATUS = 'Misafir modunda devam ediyorsunuz. Programı kullanabilir ve yazdırabilirsiniz.'

const EMPTY_AUTH_FORM: AuthFormState = {
  fullName: '',
  identity: '',
  password: '',
}

const EMPTY_MANAGED_STUDENT_FORM: ManagedStudentCreateForm = {
  fullName: '',
  educationLevel: '',
  classLevel: '',
  examTrack: '',
  password: '',
}

const sortStudentsByName = (students: ManagedStudent[]) =>
  [...students].sort((left, right) => (left.full_name || '').localeCompare(right.full_name || '', 'tr'))

const getTeacherStudentsStorageKey = (profileId: string) => (profileId ? `teacher_students_cache_${profileId}` : '')

const readManagedStudentsFromLocalCache = (profileId: string) => {
  const key = getTeacherStudentsStorageKey(profileId)

  if (!key) {
    return []
  }

  try {
    const raw = localStorage.getItem(key)

    if (!raw) {
      return []
    }

    const parsed = JSON.parse(raw) as ManagedStudent[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const persistManagedStudentsToLocalCache = (profileId: string, students: ManagedStudent[]) => {
  const key = getTeacherStudentsStorageKey(profileId)

  if (!key) {
    return
  }

  localStorage.setItem(key, JSON.stringify(students))
}

const buildDraftFromProgram = (program: ProgramRecord) => {
  const normalized = normalizeDraft(program.draft_json ?? createEmptyDraft())

  if (!normalized.educationLevel && normalized.classLevel) {
    normalized.educationLevel = inferEducationLevel(normalized.classLevel)
  }

  return normalized
}

function App() {
  const [step, setStep] = useState<Step>('setup')
  const [draft, setDraft] = useState<ProgramDraft>(createEmptyDraft())
  const [statusText, setStatusText] = useState(GUEST_STATUS)
  const [setupError, setSetupError] = useState('')
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [authRole, setAuthRole] = useState<UserRole>('teacher')
  const [authForm, setAuthForm] = useState<AuthFormState>(EMPTY_AUTH_FORM)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authSuccess, setAuthSuccess] = useState('')

  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarViewDate, setCalendarViewDate] = useState(new Date())
  const [calendarRange, setCalendarRange] = useState({ start: '', end: '' })

  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null)
  const [linkedStudents, setLinkedStudents] = useState<ManagedStudent[]>([])
  const [linkedTeachers, setLinkedTeachers] = useState<Profile[]>([])
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [teacherPrograms, setTeacherPrograms] = useState<ProgramRecord[]>([])
  const [studentPrograms, setStudentPrograms] = useState<ProgramRecord[]>([])

  const [currentEditingProgramId, setCurrentEditingProgramId] = useState('')
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicProgressOverride>>({})
  const [analysisSelectedLesson, setAnalysisSelectedLesson] = useState('')
  const [analysisReturnStep, setAnalysisReturnStep] = useState<'setup' | 'editor'>('editor')

  const [managedStudentForm, setManagedStudentForm] = useState<ManagedStudentCreateForm>(EMPTY_MANAGED_STUDENT_FORM)
  const [managedStudentMessage, setManagedStudentMessage] = useState<SaveFeedback | null>(null)
  const [showSelectedStudentPrograms, setShowSelectedStudentPrograms] = useState(false)

  const [autoPrintMode, setAutoPrintMode] = useState<AutoPrintMode>(null)

  const hasLoadedInitialDraft = useRef(false)
  const selectedStudentIdRef = useRef('')

  useEffect(() => {
    selectedStudentIdRef.current = selectedStudentId
  }, [selectedStudentId])

  const selectedStudent = useMemo(
    () => linkedStudents.find((item) => item.id === selectedStudentId) ?? null,
    [linkedStudents, selectedStudentId],
  )

  const { educationLevel, classLevel, examTrack, studyField } = draft

  const lessons = useMemo(
    () => getLessonsByDraft({ educationLevel, classLevel, examTrack, studyField }),
    [educationLevel, classLevel, examTrack, studyField],
  )

  const weeklySummary = useMemo(() => buildWeeklySummary(draft.days), [draft.days])

  const questionTrackerRows = useMemo(
    () => (draft.includeQuestionTracker ? buildQuestionTrackerRows(draft.days) : []),
    [draft.includeQuestionTracker, draft.days],
  )

  const sortedTeacherPrograms = useMemo(
    () => sortProgramsByCoveredDates(teacherPrograms),
    [teacherPrograms],
  )

  const sortedStudentPrograms = useMemo(
    () => sortProgramsByCoveredDates(studentPrograms),
    [studentPrograms],
  )

  const analysisLessons = useMemo(
    () => buildDetailedTopicProgress(selectedStudent, teacherPrograms, topicOverrides),
    [selectedStudent, teacherPrograms, topicOverrides],
  )

  const showRoleTools = currentProfile?.role === 'student' || (currentProfile?.role === 'teacher' && step === 'setup')
  const showTeacherStudentPicker = currentProfile?.role === 'teacher'
  const isStudentMode = currentProfile?.role === 'student'

  const syncTeacherSelection = useCallback(
    async (studentId: string, students: ManagedStudent[], session: Session | null) => {
      setSelectedStudentId(studentId)
      setCurrentEditingProgramId('')
      setTopicOverrides({})
      setAnalysisSelectedLesson('')
      setShowSelectedStudentPrograms(false)

      const student = students.find((item) => item.id === studentId) ?? null

      if (!student) {
        setTeacherPrograms([])
        return
      }

      setDraft((current) => ({
        ...current,
        student: student.full_name || '',
        educationLevel: student.education_level || '',
        classLevel: student.education_level === 'Lisans' ? '' : student.class_level || '',
        examTrack: student.exam_track || '',
        studyField: student.study_field || '',
      }))

      if (!session) {
        setTeacherPrograms([])
        return
      }

      const [programs, overrides] = await Promise.all([
        listStudyProgramsForTeacher(student.id, session),
        loadTeacherTopicProgressOverrides(student.id, session),
      ])

      setTeacherPrograms(programs)
      setTopicOverrides(overrides)
    },
    [],
  )

  const bootstrapAuthState = useCallback(
    async (sessionOverride?: Session | null) => {
      if (!isSupabaseConfigured()) {
        setStatusText(GUEST_STATUS)
        return
      }

      const activeSession = sessionOverride === undefined ? await getCurrentSession() : sessionOverride
      setCurrentSession(activeSession)

      if (!activeSession?.user) {
        setCurrentProfile(null)
        setLinkedStudents([])
        setLinkedTeachers([])
        setTeacherPrograms([])
        setStudentPrograms([])
        setSelectedStudentId('')
        setCurrentEditingProgramId('')
        setTopicOverrides({})
        setAnalysisSelectedLesson('')
        setStatusText(GUEST_STATUS)
        return
      }

      const fetchedProfile = await getProfileFromSession(activeSession)

      if (!fetchedProfile) {
        setStatusText(GUEST_STATUS)
        return
      }

      const ensuredProfile = await ensureProfileRow(activeSession, fetchedProfile)
      setCurrentProfile(ensuredProfile)

      if (ensuredProfile.role === 'teacher') {
        setDraft((current) => ({
          ...current,
          teacher: current.teacher || ensuredProfile.full_name || '',
        }))

        const remoteStudents = await loadManagedStudents(ensuredProfile.id, activeSession)
        const sessionStudents = getManagedStudentsFromSession(activeSession)
        const cachedStudents = readManagedStudentsFromLocalCache(ensuredProfile.id)
        const nextStudents = sortStudentsByName(
          remoteStudents ?? (sessionStudents.length ? sessionStudents : cachedStudents),
        )

        setLinkedStudents(nextStudents)
        setLinkedTeachers([])
        setStudentPrograms([])
        persistManagedStudentsToLocalCache(ensuredProfile.id, nextStudents)

        const nextSelectedId = nextStudents.some((item) => item.id === selectedStudentIdRef.current)
          ? selectedStudentIdRef.current
          : nextStudents[0]?.id ?? ''

        await syncTeacherSelection(nextSelectedId, nextStudents, activeSession)
      } else {
        setLinkedStudents([])
        setTeacherPrograms([])
        setSelectedStudentId('')
        setDraft((current) => ({
          ...current,
          student: current.student || ensuredProfile.full_name || '',
        }))

        const studentRow = await ensureStudentRow(ensuredProfile.id)

        let nextLinkedTeachers = studentRow ? await loadLinkedTeachers(studentRow.id) : []

        if (!nextLinkedTeachers.length) {
          const metadata = (activeSession.user.user_metadata ?? {}) as Record<string, string>
          if (metadata.teacher_name || metadata.teacher_id) {
            nextLinkedTeachers = [{
              id: metadata.teacher_id || 'teacher-fallback',
              full_name: metadata.teacher_name || 'Öğretmen',
              email: '',
              role: 'teacher',
            }]
          }
        }

        setLinkedTeachers(nextLinkedTeachers)

        const programs = await listStudyProgramsForStudent(activeSession)
        setStudentPrograms(programs)

        if (programs[0]?.draft_json) {
          setDraft(buildDraftFromProgram(programs[0]))
          setStep('editor')
        }
      }

      setStatusText(
        `${ensuredProfile.full_name || ensuredProfile.email || 'Kullanıcı'} olarak giriş yaptınız. Rol: ${
          ensuredProfile.role === 'teacher' ? 'Öğretmen' : 'Öğrenci'
        }.`,
      )
    },
    [syncTeacherSelection],
  )

  useEffect(() => {
    const savedDraft = loadDraftFromStorage()

    if (savedDraft) {
      setDraft(savedDraft)

      if (savedDraft.start && savedDraft.end && savedDraft.days.length) {
        setStep('editor')
      }
    }

    hasLoadedInitialDraft.current = true
    void bootstrapAuthState()
  }, [bootstrapAuthState])

  useEffect(() => {
    if (!hasLoadedInitialDraft.current) {
      return
    }

    persistDraftToStorage(draft)
  }, [draft])

  useEffect(() => {
    if (
      !autoPrintMode
      || (autoPrintMode === 'program' && step !== 'print')
      || (autoPrintMode === 'analysis' && step !== 'analysis')
    ) {
      return
    }

    const handleAfterPrint = () => {
      if (autoPrintMode === 'program') {
        setStep('editor')
      }

      setAutoPrintMode(null)
    }

    const timeoutId = window.setTimeout(() => {
      window.print()
    }, autoPrintMode === 'program' ? 320 : 220)

    window.addEventListener('afterprint', handleAfterPrint)

    return () => {
      window.clearTimeout(timeoutId)
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [autoPrintMode, step])

  const resetAuthForm = () => {
    setAuthForm(EMPTY_AUTH_FORM)
    setAuthError('')
    setAuthSuccess('')
  }

  const handleOpenAuthModal = (mode: 'signin' | 'signup') => {
    setAuthMode(mode)
    setAuthRole('teacher')
    resetAuthForm()
    setAuthModalOpen(true)
  }

  const handleContinueAsGuest = () => {
    setAuthModalOpen(false)
    setStatusText(GUEST_CONTINUE_STATUS)
  }

  const handleAuthSubmit = async () => {
    setAuthError('')
    setAuthSuccess('')

    if (!authForm.identity || !authForm.password) {
      setAuthError(authRole === 'student' ? 'Kullanıcı adı ve şifre zorunludur.' : 'E-posta ve şifre zorunludur.')
      return
    }

    if (authMode === 'signup' && !authForm.fullName) {
      setAuthError('Ad soyad zorunludur.')
      return
    }

    setAuthBusy(true)

    try {
      if (authMode === 'signup') {
        await signUpTeacher(authForm.fullName, authForm.identity, authForm.password)
        setAuthSuccess('Öğretmen hesabı oluşturuldu. E-posta doğrulaması açıksa mailinizi kontrol edin.')
        return
      }

      const session = await signInWithRole(authRole, authForm.identity, authForm.password)

      if (!session?.user) {
        setAuthError('Giriş başarılı görünüyor ancak oturum açılamadı. Tekrar deneyin.')
        return
      }

      setAuthModalOpen(false)
      resetAuthForm()
      await bootstrapAuthState(session)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'İşlem sırasında beklenmeyen bir hata oluştu.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleSignOut = async () => {
    resetAuthForm()
    setAuthModalOpen(false)
    await signOutFromSupabase()
    await bootstrapAuthState(null)
  }

  const handleOpenCalendar = () => {
    setCalendarRange({ start: draft.start, end: draft.end })
    setCalendarViewDate(draft.start ? new Date(`${draft.start}T00:00:00`) : new Date())
    setCalendarOpen(true)
  }

  const handleSelectCalendarDate = (value: string) => {
    setCalendarRange((current) => {
      if (!current.start || current.end) {
        return { start: value, end: '' }
      }

      if (value < current.start) {
        return { start: value, end: current.start }
      }

      return { start: current.start, end: value }
    })
  }

  const handleApplyDateRange = () => {
    if (!calendarRange.start || !calendarRange.end) {
      window.alert('Lütfen başlangıç ve bitiş tarihini seçiniz.')
      return
    }

    if (calendarRange.start > calendarRange.end) {
      window.alert('Başlangıç tarihi bitiş tarihinden sonra olamaz.')
      return
    }

    setDraft((current) => ({
      ...current,
      start: calendarRange.start,
      end: calendarRange.end,
    }))
    setCalendarOpen(false)
  }

  const handleGoNext = () => {
    const normalizedDraft: ProgramDraft = {
      ...draft,
      classLevel: draft.educationLevel === 'Lisans' ? 'Lisans' : draft.classLevel,
    }

    const validationError = validateSetupDraft(normalizedDraft)
    setSetupError(validationError)

    if (validationError) {
      return
    }

    setDraft((current) => ({
      ...normalizedDraft,
      days: buildDraftDays(normalizedDraft.start, normalizedDraft.end, current.days),
    }))
    setSaveFeedback(null)
    setStep('editor')
  }

  const handleGoBack = () => {
    if (isStudentMode) {
      return
    }

    setStep('setup')
  }

  const handleRowChange = (dayIndex: number, rowIndex: number, field: keyof ProgramRow, value: string) => {
    setDraft((current) => {
      const nextDays = current.days.map((day, currentDayIndex) => {
        if (currentDayIndex !== dayIndex) {
          return day
        }

        const nextRows = day.rows.map((row, currentRowIndex) => {
          if (currentRowIndex !== rowIndex) {
            return row
          }

          const nextRow = { ...row, [field]: value }

          if (field === 'lesson') {
            const validTopics = getTopicsForLesson(current, value)
            if (!validTopics.includes(nextRow.topic)) {
              nextRow.topic = ''
            }
          }

          if (field === 'method' && value !== 'Soru Çözümü') {
            nextRow.questionCount = ''
          }

          return nextRow
        })

        return {
          ...day,
          rows: field === 'time' && rowIndex === 0 && value
            ? applySequentialTimesToRows(nextRows, value)
            : nextRows,
        }
      })

      if (field === 'time' && rowIndex === 0 && value && dayIndex === 0) {
        const template = nextDays[0].rows.map((row) => row.time)

        return {
          ...current,
          days: nextDays.map((day, index) => (
            index === 0
              ? day
              : {
                  ...day,
                  rows: day.rows.map((row, templateIndex) => ({
                    ...row,
                    time: template[templateIndex] || row.time,
                  })),
                }
          )),
        }
      }

      return { ...current, days: nextDays }
    })
  }

  const handleAddRow = (dayIndex: number) => {
    setDraft((current) => {
      const nextDays = current.days.map((day, index) => {
        if (index !== dayIndex) {
          return day
        }

        return {
          ...day,
          rows: [...day.rows, createEmptyRow()],
        }
      })

      if (dayIndex === 0) {
        const firstTime = nextDays[0]?.rows[0]?.time

        if (!firstTime) {
          return { ...current, days: nextDays }
        }

        const normalizedFirstDay = {
          ...nextDays[0],
          rows: applySequentialTimesToRows(nextDays[0].rows, firstTime),
        }
        const template = normalizedFirstDay.rows.map((row) => row.time)

        return {
          ...current,
          days: nextDays.map((day, index) => (
            index === 0
              ? normalizedFirstDay
              : {
                  ...day,
                  rows: day.rows.map((row, templateIndex) => ({
                    ...row,
                    time: template[templateIndex] || row.time,
                  })),
                }
          )),
        }
      }

      const template = getFirstDayTimeTemplate(nextDays)
      return {
        ...current,
        days: nextDays.map((day, index) => {
          if (index !== dayIndex) {
            return day
          }

          const lastIndex = day.rows.length - 1
          return {
            ...day,
            rows: day.rows.map((row, rowIndex) => (
              rowIndex === lastIndex && template[lastIndex]
                ? { ...row, time: template[lastIndex] }
                : row
            )),
          }
        }),
      }
    })
  }

  const handleRemoveRow = (dayIndex: number) => {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day, index) => {
        if (index !== dayIndex || day.rows.length <= 1) {
          return day
        }

        return {
          ...day,
          rows: day.rows.slice(0, -1),
        }
      }),
    }))
  }

  const openProgramRecord = (program: ProgramRecord, keepProgramId: boolean) => {
    if (!program.draft_json) {
      return
    }

    setDraft(buildDraftFromProgram(program))
    setCurrentEditingProgramId(keepProgramId ? program.id : '')
    setSaveFeedback(null)
    setStep('editor')
  }

  const handleSaveProgram = async () => {
    setSaveFeedback(null)

    if (!currentProfile || currentProfile.role !== 'teacher') {
      setSaveFeedback({ type: 'success', message: 'Program taslağı bu cihazda kaydedildi.' })
      setStatusText('Program taslağı kaydedildi.')
      return
    }

    if (!selectedStudent) {
      setSaveFeedback({ type: 'error', message: 'Önce kayıtlı bir öğrenci seçiniz.' })
      setStatusText('Önce kayıtlı bir öğrenci seçiniz.')
      return
    }

    if (!currentSession) {
      setSaveFeedback({ type: 'error', message: 'Program kaydedilemedi: oturum bulunamadı.' })
      setStatusText('Program kaydedilemedi: oturum bulunamadı.')
      return
    }

    try {
      const result = await saveStudyProgram({
        session: currentSession,
        currentEditingProgramId,
        selectedStudent,
        currentProfile,
        draft,
      })

      setCurrentEditingProgramId(result.program?.id ?? currentEditingProgramId)
      setSaveFeedback({
        type: 'success',
        message: result.mode === 'updated' ? 'Program güncellendi.' : 'Program veritabanına kaydedildi.',
      })
      setStatusText(result.mode === 'updated' ? 'Program güncellendi.' : 'Program veritabanına kaydedildi.')

      const programs = await listStudyProgramsForTeacher(selectedStudent.id, currentSession)
      setTeacherPrograms(programs)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Program kaydedilemedi.'
      setSaveFeedback({ type: 'error', message })
      setStatusText(message)
    }
  }

  const handleOpenAnalysis = async (fromStep: 'setup' | 'editor') => {
    if (!currentProfile || currentProfile.role !== 'teacher') {
      return
    }

    if (!selectedStudent) {
      setStatusText('Analizi görmek için önce kayıtlı bir öğrenci seçin.')
      return
    }

    if (currentSession) {
      const [programs, overrides] = await Promise.all([
        listStudyProgramsForTeacher(selectedStudent.id, currentSession),
        loadTeacherTopicProgressOverrides(selectedStudent.id, currentSession),
      ])

      setTeacherPrograms(programs)
      setTopicOverrides(overrides)
    }

    setAnalysisReturnStep(fromStep)
    setStep('analysis')
  }

  const handleSaveAnalysis = async () => {
    if (!selectedStudent || !currentSession) {
      setStatusText('Analiz kaydedilemedi: öğrenci veya oturum bulunamadı.')
      return
    }

    try {
      const overrides = await saveTeacherTopicProgress(selectedStudent.id, topicOverrides, currentSession)
      setTopicOverrides(overrides)
      setStatusText('Analiz kaydedildi.')
    } catch (error) {
      setStatusText(error instanceof Error ? error.message : 'Analiz kaydedilemedi.')
    }
  }

  const handleDeleteProgram = async (programId: string) => {
    if (!currentSession) {
      setStatusText('Program silinemedi: oturum bulunamadı.')
      return
    }

    const confirmed = window.confirm('Bu kayıtlı program silinsin mi? Bu işlem analizleri de günceller.')

    if (!confirmed) {
      return
    }

    try {
      await deleteStudyProgram(programId, currentSession)
      setTeacherPrograms((current) => current.filter((item) => item.id !== programId))
      setStudentPrograms((current) => current.filter((item) => item.id !== programId))

      if (currentEditingProgramId === programId) {
        setCurrentEditingProgramId('')
      }

      setStatusText('Program silindi. Analiz güncellendi.')
    } catch (error) {
      setStatusText(error instanceof Error ? error.message : 'Program silinemedi.')
    }
  }

  const handleTeacherStudentChange = async (studentId: string) => {
    await syncTeacherSelection(studentId, linkedStudents, currentSession)
  }

  const handleCreateManagedStudent = async () => {
    if (!currentProfile || currentProfile.role !== 'teacher' || !currentSession) {
      return
    }

    setManagedStudentMessage(null)

    if (!managedStudentForm.fullName) {
      setManagedStudentMessage({ type: 'error', message: 'Öğrencinin ad soyad bilgisi zorunludur.' })
      return
    }

    if (!managedStudentForm.educationLevel) {
      setManagedStudentMessage({ type: 'error', message: 'Öğrenci için kademe seçiniz.' })
      return
    }

    if (managedStudentForm.educationLevel !== 'Lisans' && !managedStudentForm.classLevel) {
      setManagedStudentMessage({ type: 'error', message: 'Ortaokul ve lise öğrencileri için sınıf seçiniz.' })
      return
    }

    if (managedStudentForm.educationLevel === 'Lisans' && !managedStudentForm.examTrack) {
      setManagedStudentMessage({ type: 'error', message: 'Lisans öğrencisi için sınav seçiniz.' })
      return
    }

    if (!managedStudentForm.password || managedStudentForm.password.length < 6) {
      setManagedStudentMessage({ type: 'error', message: 'Şifre en az 6 karakter olmalıdır.' })
      return
    }

    try {
      const result = await createManagedStudentAccount({
        teacherProfileId: currentProfile.id,
        session: currentSession,
        schoolName: draft.schoolName,
        fullName: managedStudentForm.fullName,
        educationLevel: managedStudentForm.educationLevel,
        classLevel: managedStudentForm.classLevel,
        examTrack: managedStudentForm.examTrack,
        password: managedStudentForm.password,
      })

      const refreshedStudents = !result.student && !result.managedStudents.length
        ? await loadManagedStudents(currentProfile.id, currentSession)
        : null
      const remoteStudents = result.managedStudents.length
        ? result.managedStudents
        : refreshedStudents ?? linkedStudents
      const nextStudents = sortStudentsByName(
        result.student
          ? [...remoteStudents.filter((item) => item.id !== result.student?.id), result.student]
          : remoteStudents,
      )

      setManagedStudentForm(EMPTY_MANAGED_STUDENT_FORM)
      setManagedStudentMessage({ type: 'success', message: `Öğrenci oluşturuldu. Kullanıcı adı: ${result.username}` })
      setLinkedStudents(nextStudents)
      persistManagedStudentsToLocalCache(currentProfile.id, nextStudents)

      if (!selectedStudentIdRef.current && nextStudents[0]) {
        await syncTeacherSelection(nextStudents[0].id, nextStudents, currentSession)
      }
    } catch (error) {
      setManagedStudentMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Öğrenci hesabı oluşturulamadı.',
      })
    }
  }

  const handleDeleteSelectedStudent = async () => {
    if (!selectedStudent || !currentSession || !currentProfile) {
      setManagedStudentMessage({ type: 'error', message: 'Silmek için önce kayıtlı bir öğrenci seçiniz.' })
      return
    }

    const confirmed = window.confirm(
      `${selectedStudent.full_name || 'Bu öğrenci'} kalıcı olarak silinsin mi? Bu işlem öğrencinin hesabını, programlarını, analiz kayıtlarını ve tüm bağlı verilerini tamamen kaldırır.`,
    )

    if (!confirmed) {
      return
    }

    try {
      const managedStudents = await deleteManagedStudent(selectedStudent.id, currentSession)
      const nextStudents = sortStudentsByName(
        managedStudents.length
          ? managedStudents
          : linkedStudents.filter((item) => item.id !== selectedStudent.id),
      )
      const nextSelectedId = nextStudents[0]?.id ?? ''

      setManagedStudentMessage({ type: 'success', message: 'Öğrenci kalıcı olarak silindi.' })
      setLinkedStudents(nextStudents)
      setTeacherPrograms([])
      setTopicOverrides({})
      setCurrentEditingProgramId('')
      persistManagedStudentsToLocalCache(currentProfile.id, nextStudents)
      await syncTeacherSelection(nextSelectedId, nextStudents, currentSession)
    } catch (error) {
      setManagedStudentMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Öğrenci silinemedi.',
      })
    }
  }

  const handleResetAll = () => {
    clearDraftFromStorage()
    setDraft(createEmptyDraft())
    setSetupError('')
    setSaveFeedback(null)
    setCurrentEditingProgramId('')
    setTopicOverrides({})
    setAnalysisSelectedLesson('')
    setStep('setup')
    setStatusText(
      currentProfile
        ? `${currentProfile.full_name || currentProfile.email || 'Hesap'} hesabı açık. Yeni taslak oluşturabilirsiniz.`
        : GUEST_STATUS,
    )
  }

  const handlePrintProgram = () => {
    setStep('print')
    setAutoPrintMode('program')
  }

  const handlePrintAnalysis = () => {
    setAutoPrintMode('analysis')
  }

  const analysisEmptyMessage = !selectedStudent
    ? 'Analizi görmek için önce kayıtlı bir öğrenci seçin.'
    : teacherPrograms.length
      ? 'Filtreye uygun konu bulunamadı.'
      : `${selectedStudent.full_name || 'Öğrenci'} için henüz kayıtlı program yok. İlk kayıttan sonra ders ders ilerleme burada görünecek.`

  return (
    <>
      <div className="page">
        <div className="app-shell">
          <div className="topbar">
            <div className="topbar-center">
              <div className="topbar-school">{draft.schoolName}</div>
              <h1>Ders Çalışma Programı</h1>
            </div>

            <div className="topbar-prepared">
              <strong>Hazırlayan:</strong>
              <br />
              Sezer Özdemir
              <br />
              Psikolojik Danışman
            </div>
          </div>

          <div className="content">
            <div className="auth-shell no-print">
              <div className="auth-meta">
                <div className="auth-title">Hesap ve Bulut Kayıt</div>
                <div className="auth-status">{statusText}</div>
              </div>

              <div className="auth-actions">
                {currentProfile ? (
                  <button type="button" className="light" onClick={handleSignOut}>
                    Çıkış Yap
                  </button>
                ) : (
                  <>
                    <button type="button" className="light" onClick={() => handleOpenAuthModal('signin')}>
                      Giriş Yap
                    </button>
                    <button type="button" className="secondary" onClick={() => handleOpenAuthModal('signup')}>
                      Öğretmen Kaydı
                    </button>
                    <button type="button" className="primary" onClick={handleContinueAsGuest}>
                      Giriş Yapmadan Devam Et
                    </button>
                  </>
                )}
              </div>
            </div>

            {step === 'setup' ? (
              <section>
                <div className="grid-2">
                  <div className="card">
                    <h2 className="step-title">Öğrenci Bilgileri</h2>

                    <div className="field">
                      <label htmlFor="schoolName">Okul Adı (İsteğe Bağlı)</label>
                      <input
                        id="schoolName"
                        value={draft.schoolName}
                        onChange={(event) => {
                          setDraft((current) => ({ ...current, schoolName: event.target.value }))
                        }}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="teacher">Öğretmen Adı Soyadı (İsteğe Bağlı)</label>
                      <input
                        id="teacher"
                        value={draft.teacher}
                        placeholder="Öğretmen adını yazabilirsiniz"
                        onChange={(event) => {
                          setDraft((current) => ({ ...current, teacher: event.target.value }))
                        }}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="student">Öğrenci Adı Soyadı (İsteğe Bağlı)</label>
                      <input
                        id="student"
                        value={draft.student}
                        placeholder="Öğrenci adını yazabilirsiniz"
                        onChange={(event) => {
                          setDraft((current) => ({ ...current, student: event.target.value }))
                        }}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="educationLevel">Kademe</label>
                      <select
                        id="educationLevel"
                        value={draft.educationLevel}
                        onChange={(event) => {
                          setDraft((current) => ({
                            ...current,
                            educationLevel: event.target.value,
                            classLevel: '',
                            examTrack: '',
                            studyField: '',
                          }))
                        }}
                      >
                        <option value="">Kademe seçiniz</option>
                        {EDUCATION_LEVEL_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    {draft.educationLevel !== 'Lisans' ? (
                      <div className="field">
                        <label htmlFor="classLevel">Sınıf</label>
                        <select
                          id="classLevel"
                          value={draft.classLevel}
                          onChange={(event) => {
                            setDraft((current) => ({
                              ...current,
                              classLevel: event.target.value,
                              examTrack: current.classLevel !== event.target.value ? '' : current.examTrack,
                              studyField: current.classLevel !== event.target.value ? '' : current.studyField,
                            }))
                          }}
                        >
                          <option value="">{draft.educationLevel ? 'Sınıf seçiniz' : 'Önce kademe seçiniz'}</option>
                          {(draft.educationLevel ? EDUCATION_LEVEL_OPTIONS.includes(draft.educationLevel) : false)
                            ? (EDUCATION_LEVELS[draft.educationLevel] ?? []).map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))
                            : null}
                        </select>
                      </div>
                    ) : null}

                    {(draft.educationLevel === 'Lisans' || draft.classLevel === '12. Sınıf') ? (
                      <div className="field">
                        <label htmlFor="examTrack">{draft.educationLevel === 'Lisans' ? 'Sınav' : '12. Sınıf Alanı'}</label>
                        <select
                          id="examTrack"
                          value={draft.examTrack}
                          onChange={(event) => {
                            setDraft((current) => ({
                              ...current,
                              examTrack: event.target.value,
                              studyField:
                                event.target.value === 'AYT' || event.target.value === 'TYT + AYT'
                                  ? current.studyField
                                  : '',
                            }))
                          }}
                        >
                          <option value="">{draft.educationLevel === 'Lisans' ? 'Sınav seçiniz' : 'Alan seçiniz'}</option>
                          {(draft.educationLevel === 'Lisans' ? ['KPSS-B', 'MEB-AGS'] : ['TYT', 'AYT', 'TYT + AYT']).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    {draft.educationLevel !== 'Lisans' && (draft.examTrack === 'AYT' || draft.examTrack === 'TYT + AYT') ? (
                      <div className="field">
                        <label htmlFor="studyField">Alan</label>
                        <select
                          id="studyField"
                          value={draft.studyField}
                          onChange={(event) => {
                            setDraft((current) => ({ ...current, studyField: event.target.value }))
                          }}
                        >
                          <option value="">Alan seçiniz</option>
                          {STUDY_FIELD_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    <div className="field checkbox-field">
                      <label>
                        <input
                          type="checkbox"
                          checked={draft.includeQuestionTracker}
                          onChange={(event) => {
                            setDraft((current) => ({
                              ...current,
                              includeQuestionTracker: event.target.checked,
                            }))
                          }}
                        />
                        Soru takip çizelgesi istiyorum
                      </label>
                    </div>
                  </div>

                  <div className="card">
                    <h2 className="step-title">Tarih Aralığı</h2>

                    <div className="field">
                      <label htmlFor="dateText">Tarih Aralığı Seçimi</label>
                      <button type="button" className="picker-trigger no-print" onClick={handleOpenCalendar}>
                        <input
                          id="dateText"
                          readOnly
                          value={draft.start && draft.end ? `${formatDateTR(draft.start)} - ${formatDateTR(draft.end)}` : ''}
                          placeholder="Tarih aralığını seçiniz"
                        />
                        <span>Takvim Aç</span>
                      </button>
                    </div>

                    <div className="actions">
                      <button type="button" className="primary" onClick={handleGoNext}>
                        Devam
                      </button>
                    </div>

                    {showTeacherStudentPicker ? (
                      <div className="mini-card linked-student-card">
                        <h4>Kayıtlı Öğrenci Sekmesi</h4>
                        <div className="mini-muted">
                          Kayıtlı öğrenciyi seçip program ekranına geçmeden doğrudan analiz açabilirsiniz.
                        </div>

                        <div className="field" style={{ marginTop: 10 }}>
                          <label htmlFor="linkedStudentSelect">Kayıtlı Öğrenci Seç</label>
                          <select
                            id="linkedStudentSelect"
                            value={selectedStudentId}
                            onChange={(event) => {
                              void handleTeacherStudentChange(event.target.value)
                            }}
                          >
                            <option value="">Öğrenci seçiniz</option>
                            {linkedStudents.map((student) => {
                              const suffix = student.education_level === 'Lisans'
                                ? ''
                                : ` • ${[student.class_level, student.education_level].filter(Boolean).join(' / ')}`
                              return (
                                <option key={student.id} value={student.id}>
                                  {student.full_name || 'Öğrenci'}
                                  {suffix}
                                </option>
                              )
                            })}
                          </select>
                        </div>

                        <div className="actions" style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="light"
                            onClick={() => {
                              if (!selectedStudent) {
                                setManagedStudentMessage({ type: 'error', message: 'Önce kayıtlı bir öğrenci seçiniz.' })
                                return
                              }

                              if (!showSelectedStudentPrograms && currentSession) {
                                void listStudyProgramsForTeacher(selectedStudent.id, currentSession).then((programs) => {
                                  setTeacherPrograms(programs)
                                })
                              }

                              setShowSelectedStudentPrograms((current) => !current)
                            }}
                          >
                            {showSelectedStudentPrograms ? 'Önceki Programları Gizle' : 'Önceki Programları Gör'}
                          </button>
                          <button type="button" className="light" onClick={() => void handleOpenAnalysis('setup')}>
                            Analize Git
                          </button>
                          <button type="button" className="light" onClick={() => void handleDeleteSelectedStudent()}>
                            Kalıcı Sil
                          </button>
                        </div>

                        {showSelectedStudentPrograms ? (
                          <div className="teacher-student-panel">
                            <div className="mini-muted">Seçili öğrencinin önceki programları</div>
                            <div className="link-list">
                              <ProgramsList
                                items={sortedTeacherPrograms}
                                emptyText="Seçili öğrenci için kayıtlı program yok."
                                onOpen={(programId) => {
                                  const program = teacherPrograms.find((item) => item.id === programId)
                                  if (program) {
                                    openProgramRecord(program, false)
                                  }
                                }}
                                onEdit={(programId) => {
                                  const program = teacherPrograms.find((item) => item.id === programId)
                                  if (program) {
                                    openProgramRecord(program, true)
                                  }
                                }}
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="error">{setupError}</div>
                  </div>
                </div>

                <div className="logo-bottom">
                  <div className="prepared-by">
                    <span>Sezer ÖZDEMİR</span>
                    <br />
                    Psikolojik Danışman
                  </div>
                </div>
              </section>
            ) : null}

            {showRoleTools ? (
              <section className="cloud-shell no-print">
                <div className="cloud-head">
                  <h3>Hesaba Özel İşlemler</h3>
                </div>

                <div className="role-tools-grid">
                  {currentProfile?.role === 'teacher' && step === 'setup' ? (
                    <div className="mini-card">
                      <h4>Öğretmen Paneli</h4>
                      <div className="mini-muted">
                        Öğrenci hesabını siz oluşturun. Öğrenci bu kullanıcı adı ve belirlediğiniz şifreyle giriş yapabilecek.
                      </div>

                      <div className="field" style={{ marginTop: 10 }}>
                        <label htmlFor="teacherStudentNameInput">Ad Soyad</label>
                        <input
                          id="teacherStudentNameInput"
                          value={managedStudentForm.fullName}
                          placeholder="Öğrenci adı soyadı"
                          onChange={(event) => {
                            setManagedStudentForm((current) => ({ ...current, fullName: event.target.value }))
                          }}
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="teacherStudentEducationLevel">Kademe</label>
                        <select
                          id="teacherStudentEducationLevel"
                          value={managedStudentForm.educationLevel}
                          onChange={(event) => {
                            setManagedStudentForm((current) => ({
                              ...current,
                              educationLevel: event.target.value,
                              classLevel: '',
                              examTrack: '',
                            }))
                          }}
                        >
                          <option value="">Kademe seçiniz</option>
                          {EDUCATION_LEVEL_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>

                      {managedStudentForm.educationLevel !== 'Lisans' ? (
                        <div className="field">
                          <label htmlFor="teacherStudentClassLevel">Sınıf</label>
                          <select
                            id="teacherStudentClassLevel"
                            value={managedStudentForm.classLevel}
                            onChange={(event) => {
                              setManagedStudentForm((current) => ({ ...current, classLevel: event.target.value }))
                            }}
                          >
                            <option value="">{managedStudentForm.educationLevel ? 'Sınıf seçiniz' : 'Önce kademe seçiniz'}</option>
                            {(managedStudentForm.educationLevel
                              ? EDUCATION_LEVELS[managedStudentForm.educationLevel] ?? []
                              : []
                            ).map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="field">
                          <label htmlFor="teacherStudentExamTrack">Sınav</label>
                          <select
                            id="teacherStudentExamTrack"
                            value={managedStudentForm.examTrack}
                            onChange={(event) => {
                              setManagedStudentForm((current) => ({ ...current, examTrack: event.target.value }))
                            }}
                          >
                            <option value="">Sınav seçiniz</option>
                            <option value="KPSS-B">KPSS-B</option>
                            <option value="MEB-AGS">MEB-AGS</option>
                          </select>
                        </div>
                      )}

                      <div className="field">
                        <label htmlFor="teacherStudentPasswordInput">Şifre</label>
                        <input
                          id="teacherStudentPasswordInput"
                          type="password"
                          value={managedStudentForm.password}
                          placeholder="En az 6 karakter"
                          onChange={(event) => {
                            setManagedStudentForm((current) => ({ ...current, password: event.target.value }))
                          }}
                        />
                      </div>

                      <div className="actions" style={{ marginTop: 10 }}>
                        <button type="button" className="primary" onClick={() => void handleCreateManagedStudent()}>
                          Öğrenciyi Oluştur
                        </button>
                      </div>

                      <div className={`teacher-result${managedStudentMessage ? ` is-${managedStudentMessage.type}` : ''}`}>
                        {managedStudentMessage?.message || ''}
                      </div>

                      <div className="teacher-student-panel">
                        <div className="mini-muted">Bağlı öğrenciler</div>
                        <div className="link-list">
                          {linkedStudents.length ? linkedStudents.map((student) => {
                            const detail = student.education_level === 'Lisans'
                              ? 'Lisans öğrencisi'
                              : [student.class_level, student.education_level].filter(Boolean).join(' / ')
                            const username = getStudentUsernameFromEmail(student.email || '')

                            return (
                              <div key={student.id} className="link-chip">
                                <strong>{student.full_name || 'Öğrenci'}</strong>
                                <br />
                                {detail || '-'}
                                {username ? (
                                  <>
                                    <br />
                                    Kullanıcı adı: <strong>{username}</strong>
                                  </>
                                ) : null}
                              </div>
                            )
                          }) : <div className="link-chip">Henüz bağlı öğrenci yok.</div>}
                        </div>
                      </div>

                      <div className="teacher-student-panel">
                        <div className="mini-muted">Seçili öğrencinin kayıtlı programları</div>
                        <div className="link-list">
                          <ProgramsList
                            items={sortedTeacherPrograms}
                            emptyText="Seçili öğrenci için kayıtlı program yok."
                            onOpen={(programId) => {
                              const program = teacherPrograms.find((item) => item.id === programId)
                              if (program) {
                                openProgramRecord(program, false)
                              }
                            }}
                            onEdit={(programId) => {
                              const program = teacherPrograms.find((item) => item.id === programId)
                              if (program) {
                                openProgramRecord(program, true)
                              }
                            }}
                            onDelete={(programId) => void handleDeleteProgram(programId)}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {currentProfile?.role === 'student' ? (
                    <div className="mini-card">
                      <h4>Öğrenci Paneli</h4>
                      <div className="mini-muted">Öğrenci hesabı başarıyla bağlandı.</div>

                      <div className="link-list">
                        {linkedTeachers.length ? linkedTeachers.map((teacher) => (
                          <div key={teacher.id} className="link-chip">
                            Öğretmen: <strong>{teacher.full_name || teacher.email || 'Öğretmen'}</strong>
                          </div>
                        )) : (
                          <div className="link-chip">Henüz bağlı öğretmen görünmüyor.</div>
                        )}

                        {currentProfile ? (
                          <div className="link-chip">
                            Kullanıcı adınız: <strong>{getStudentUsernameFromEmail(currentProfile.email || '') || '-'}</strong>
                          </div>
                        ) : null}
                      </div>

                      <div className="teacher-student-panel">
                        <div className="mini-muted">Kaydedilmiş programlarınız</div>
                        <div className="link-list">
                          <ProgramsList
                            items={sortedStudentPrograms}
                            emptyText="Kayıtlı program bulunmuyor."
                            onOpen={(programId) => {
                              const program = studentPrograms.find((item) => item.id === programId)
                              if (program) {
                                openProgramRecord(program, false)
                              }
                            }}
                            onDelete={(programId) => void handleDeleteProgram(programId)}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {step === 'editor' ? (
              <section>
                <div className="meta-header">
                  <div className="meta-left">
                    <div>{draft.schoolName ? `Okul: ${draft.schoolName}` : ''}</div>
                    <div>{draft.student ? `Öğrenci: ${draft.student}` : ''}</div>
                    <div className="meta-date">
                      {draft.start && draft.end ? `Tarih: ${formatDateTR(draft.start)} - ${formatDateTR(draft.end)}` : ''}
                    </div>
                  </div>
                  <div>{draft.teacher ? `Hazırlayan: ${draft.teacher}` : ''}</div>
                </div>

                <div className="week-layout">
                  {draft.days.map((day, dayIndex) => (
                    <DayCard
                      key={day.title}
                      day={day}
                      dayIndex={dayIndex}
                      lessons={lessons}
                      getTopicsForLesson={(lesson) => getTopicsForLesson(draft, lesson)}
                      onRowChange={handleRowChange}
                      onAddRow={handleAddRow}
                      onRemoveRow={handleRemoveRow}
                    />
                  ))}

                  {draft.days.length ? (
                    <div className="notes-card">
                      <div className="notes-header">Çalışma Alanı</div>

                      <div className="notes-body">
                        <div className="summary-panel">
                          <div className="summary-kicker">Ders Özeti</div>
                          <div className="summary-box">
                            {weeklySummary.length ? (
                              weeklySummary.map((item) => (
                                <div key={item.lesson}>
                                  {item.lesson}: {item.count} ders saati
                                </div>
                              ))
                            ) : (
                              'Henüz ders seçilmedi'
                            )}
                          </div>
                          <div className="hint">Seçilen derslerin toplam ders saati burada düzenli bir özet olarak görünür.</div>
                        </div>

                        <div className="notes-panel">
                          <label htmlFor="weeklyNotes">Programa dair notlar</label>
                          <textarea
                            id="weeklyNotes"
                            rows={6}
                            value={draft.notes}
                            placeholder="Hedefleriniz, önemli hatırlatmalarınız ve değerlendirme notlarınız..."
                            onChange={(event) => {
                              setDraft((current) => ({ ...current, notes: event.target.value }))
                            }}
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {draft.includeQuestionTracker && questionTrackerRows.length ? (
                  <QuestionTrackerTable rows={questionTrackerRows} />
                ) : null}

                {saveFeedback ? (
                  <div className={`save-feedback no-print is-${saveFeedback.type}`}>{saveFeedback.message}</div>
                ) : null}

                <div className="actions no-print">
                  {!isStudentMode ? (
                    <button type="button" className="secondary" onClick={handleGoBack}>
                      Geri
                    </button>
                  ) : null}

                  {currentProfile?.role === 'teacher' ? (
                    <button type="button" className="light" onClick={() => void handleOpenAnalysis('editor')}>
                      Analizi Gör
                    </button>
                  ) : null}

                  {!isStudentMode ? (
                    <button type="button" className="light" onClick={() => void handleSaveProgram()}>
                      Programı Kaydet
                    </button>
                  ) : null}

                  <button type="button" className="primary" onClick={handlePrintProgram}>
                    Yazdır / PDF
                  </button>
                </div>
              </section>
            ) : null}

            {step === 'print' ? (
              <section>
                <div className="meta-header">
                  <div className="meta-left">
                    <div>{draft.schoolName ? `Okul: ${draft.schoolName}` : ''}</div>
                    <div>{draft.student ? `Öğrenci: ${draft.student}` : ''}</div>
                    <div className="meta-date">
                      {draft.start && draft.end ? `Tarih: ${formatDateTR(draft.start)} - ${formatDateTR(draft.end)}` : ''}
                    </div>
                  </div>
                  <div>{draft.teacher ? `Hazırlayan: ${draft.teacher}` : ''}</div>
                </div>

                <div className="print-grid">
                  {draft.days.map((day) => {
                    const nonEmptyRows = day.rows.filter((row) => row.time || row.lesson || row.topic || row.method)

                    return (
                      <div key={day.title} className="print-day-card">
                        <div className="print-day-title">{day.title}</div>

                        <table className="result-day-table">
                          <thead>
                            <tr>
                              <th style={{ width: 50 }}>Saat</th>
                              <th style={{ width: 108 }}>Ders</th>
                              <th>Konu</th>
                              <th style={{ width: 88 }}>Yöntem</th>
                            </tr>
                          </thead>

                          <tbody>
                            {nonEmptyRows.length ? nonEmptyRows.map((row, index) => (
                              <tr key={`${day.title}-${index}`}>
                                <td>{row.time}</td>
                                <td>{row.lesson}</td>
                                <td>{row.topic}</td>
                                <td>
                                  {row.method === 'Soru Çözümü' && row.questionCount
                                    ? `${row.method} (${row.questionCount} soru)`
                                    : row.method}
                                </td>
                              </tr>
                            )) : (
                              <tr>
                                <td colSpan={4}>Henüz ders seçilmedi</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )
                  })}
                </div>

                <div className="print-bottom-row">
                  <div className="card summary-stage-card">
                    <h3>Haftalık Ders Özeti</h3>
                    <div className="summary-box">
                      {weeklySummary.length ? (
                        weeklySummary.map((item) => (
                          <div key={item.lesson}>
                            {item.lesson}: {item.count} ders saati
                          </div>
                        ))
                      ) : (
                        'Henüz ders seçilmedi'
                      )}
                    </div>
                  </div>

                  {draft.includeQuestionTracker && questionTrackerRows.length ? (
                    <QuestionTrackerTable rows={questionTrackerRows} />
                  ) : null}
                </div>

                {saveFeedback ? (
                  <div className={`save-feedback no-print is-${saveFeedback.type}`}>{saveFeedback.message}</div>
                ) : null}

                <div className="actions no-print">
                  <button type="button" className="secondary" onClick={() => setStep('editor')}>
                    Düzenle
                  </button>

                  {!isStudentMode ? (
                    <button type="button" className="light" onClick={() => void handleSaveProgram()}>
                      Programı Kaydet
                    </button>
                  ) : null}

                  <button type="button" className="primary" onClick={() => setAutoPrintMode('program')}>
                    Yazdır
                  </button>
                  <button type="button" className="light" onClick={handleResetAll}>
                    Yeni
                  </button>
                </div>
              </section>
            ) : null}

            {step === 'analysis' ? (
              <section>
                <AnalysisBoard
                  student={selectedStudent}
                  programCount={teacherPrograms.length}
                  lessons={analysisLessons}
                  selectedLesson={analysisSelectedLesson}
                  onLessonChange={setAnalysisSelectedLesson}
                  onToggleCompleted={(lesson, topic, checked) => {
                    setTopicOverrides((current) => {
                      const key = getTopicOverrideKey(lesson, topic)
                      const nextOverrides = { ...current }

                      if (checked) {
                        nextOverrides[key] = {
                          lesson,
                          topic,
                          is_completed: true,
                          updated_at: new Date().toISOString(),
                        }
                      } else {
                        delete nextOverrides[key]
                      }

                      return nextOverrides
                    })
                  }}
                  emptyMessage={analysisEmptyMessage}
                />

                <div className="actions no-print">
                  <button type="button" className="light" onClick={() => void handleSaveAnalysis()}>
                    Analizi Kaydet
                  </button>
                  <button type="button" className="primary" onClick={handlePrintAnalysis}>
                    Yazdır / PDF
                  </button>
                  <button type="button" className="secondary" onClick={() => setStep(analysisReturnStep)}>
                    Programa Dön
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>

      <AuthModal
        open={authModalOpen}
        mode={authMode}
        role={authRole}
        busy={authBusy}
        form={authForm}
        error={authError}
        success={authSuccess}
        onClose={() => {
          setAuthModalOpen(false)
          resetAuthForm()
        }}
        onRoleChange={setAuthRole}
        onFieldChange={(field, value) => {
          setAuthForm((current) => ({ ...current, [field]: value }))
        }}
        onSubmit={() => void handleAuthSubmit()}
      />

      <CalendarModal
        open={calendarOpen}
        start={calendarRange.start}
        end={calendarRange.end}
        viewDate={calendarViewDate}
        onClose={() => setCalendarOpen(false)}
        onMonthChange={(stepValue) => {
          setCalendarViewDate(
            (current) => new Date(current.getFullYear(), current.getMonth() + stepValue, 1),
          )
        }}
        onSelectDate={handleSelectCalendarDate}
        onApply={handleApplyDateRange}
      />
    </>
  )
}

export default App

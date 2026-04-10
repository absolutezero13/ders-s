export type TopicMap = Record<string, string[]>

export type UserRole = 'teacher' | 'student'

export type SaveFeedbackType = 'success' | 'error'

export interface ProgramRow {
  time: string
  lesson: string
  topic: string
  method: string
  questionCount: string
}

export interface ProgramDay {
  title: string
  rows: ProgramRow[]
}

export interface ProgramDraft {
  schoolName: string
  student: string
  teacher: string
  includeQuestionTracker: boolean
  educationLevel: string
  classLevel: string
  examTrack: string
  studyField: string
  start: string
  end: string
  days: ProgramDay[]
  notes: string
}

export interface QuestionTrackerRow {
  lesson: string
  topic: string
  questionCount: string
}

export interface SaveFeedback {
  type: SaveFeedbackType
  message: string
}

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
}

export interface StudentRow {
  id: string
  profile_id: string
  school_name: string
  education_level: string
  class_level: string
  exam_track: string
  study_field: string
}

export interface ManagedStudent {
  id: string
  profile_id: string
  full_name: string
  email: string
  school_name: string
  education_level: string
  class_level: string
  exam_track: string
  study_field: string
}

export interface ProgramRecord {
  id: string
  title: string
  student_name: string
  teacher_name: string
  start_date: string
  end_date: string
  created_at: string
  draft_json: ProgramDraft | null
}

export interface TopicProgressOverride {
  lesson: string
  topic: string
  is_completed: boolean
  updated_at: string
}

export interface TopicProgressEntry {
  topic: string
  methods: Record<string, number>
  questionTotal: number
  studyCount: number
  lastWorkedAt: string
  progressRate: number
  isCompleted: boolean
}

export interface LessonProgressEntry {
  lesson: string
  topics: TopicProgressEntry[]
  lessonRate: number
  completedTopicCount: number
  totalQuestionCount: number
}

export interface AuthFormState {
  fullName: string
  identity: string
  password: string
}

export interface ManagedStudentCreateForm {
  fullName: string
  educationLevel: string
  classLevel: string
  examTrack: string
  password: string
}

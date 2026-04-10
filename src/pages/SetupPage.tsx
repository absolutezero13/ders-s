import type { Dispatch, SetStateAction } from 'react'

import { ProgramsList } from '../components/ProgramsList'
import { formatDateTR } from '../lib/date'
import { EDUCATION_LEVEL_OPTIONS, EDUCATION_LEVELS, STUDY_FIELD_OPTIONS } from '../data/legacy'
import { EducationLevel, ExamTrack, type ManagedStudent, type ProgramDraft, type ProgramRecord } from '../types'

interface SetupPageProps {
  draft: ProgramDraft
  setDraft: Dispatch<SetStateAction<ProgramDraft>>
  setupError: string
  showTeacherStudentPicker: boolean
  linkedStudents: ManagedStudent[]
  selectedStudentId: string
  showSelectedStudentPrograms: boolean
  sortedTeacherPrograms: ProgramRecord[]
  onGoNext: () => void
  onOpenCalendar: () => void
  onTeacherStudentChange: (studentId: string) => void
  onToggleSelectedStudentPrograms: () => void
  onOpenAnalysis: () => void
  onDeleteSelectedStudent: () => void
  onOpenTeacherProgram: (programId: string) => void
  onEditTeacherProgram: (programId: string) => void
}

export function SetupPage({
  draft,
  setDraft,
  setupError,
  showTeacherStudentPicker,
  linkedStudents,
  selectedStudentId,
  showSelectedStudentPrograms,
  sortedTeacherPrograms,
  onGoNext,
  onOpenCalendar,
  onTeacherStudentChange,
  onToggleSelectedStudentPrograms,
  onOpenAnalysis,
  onDeleteSelectedStudent,
  onOpenTeacherProgram,
  onEditTeacherProgram,
}: SetupPageProps) {
  return (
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
                  educationLevel: event.target.value as ProgramDraft['educationLevel'],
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

          {draft.educationLevel !== EducationLevel.Undergraduate ? (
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
                {(draft.educationLevel ? EDUCATION_LEVELS[draft.educationLevel] ?? [] : []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {(draft.educationLevel === EducationLevel.Undergraduate || draft.classLevel === '12. Sınıf') ? (
            <div className="field">
              <label htmlFor="examTrack">{draft.educationLevel === EducationLevel.Undergraduate ? 'Sınav' : '12. Sınıf Alanı'}</label>
              <select
                id="examTrack"
                value={draft.examTrack}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    examTrack: event.target.value as ProgramDraft['examTrack'],
                    studyField:
                      event.target.value === ExamTrack.AYT || event.target.value === ExamTrack.TYTAndAYT
                        ? current.studyField
                        : '',
                  }))
                }}
              >
                <option value="">{draft.educationLevel === EducationLevel.Undergraduate ? 'Sınav seçiniz' : 'Alan seçiniz'}</option>
                {(draft.educationLevel === EducationLevel.Undergraduate
                  ? [ExamTrack.KPSSB, ExamTrack.MEBAGS]
                  : [ExamTrack.TYT, ExamTrack.AYT, ExamTrack.TYTAndAYT]).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {draft.educationLevel !== EducationLevel.Undergraduate && (draft.examTrack === ExamTrack.AYT || draft.examTrack === ExamTrack.TYTAndAYT) ? (
            <div className="field">
              <label htmlFor="studyField">Alan</label>
              <select
                id="studyField"
                value={draft.studyField}
                onChange={(event) => {
                  setDraft((current) => ({ ...current, studyField: event.target.value as ProgramDraft['studyField'] }))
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
            <button type="button" className="picker-trigger no-print" onClick={onOpenCalendar}>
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
            <button type="button" className="primary" onClick={onGoNext}>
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
                    onTeacherStudentChange(event.target.value)
                  }}
                >
                  <option value="">Öğrenci seçiniz</option>
                  {linkedStudents.map((student) => {
                    const suffix = student.education_level === EducationLevel.Undergraduate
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
                <button type="button" className="light" onClick={onToggleSelectedStudentPrograms}>
                  {showSelectedStudentPrograms ? 'Önceki Programları Gizle' : 'Önceki Programları Gör'}
                </button>
                <button type="button" className="light" onClick={onOpenAnalysis}>
                  Analize Git
                </button>
                <button type="button" className="light" onClick={onDeleteSelectedStudent}>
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
                      onOpen={onOpenTeacherProgram}
                      onEdit={onEditTeacherProgram}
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
  )
}

import type { Dispatch, SetStateAction } from 'react'

import { ProgramsList } from './ProgramsList'
import { EDUCATION_LEVEL_OPTIONS, EDUCATION_LEVELS } from '../data/legacy'
import { EducationLevel, ExamTrack, type ManagedStudent, type ManagedStudentCreateForm, type ProgramRecord, type SaveFeedback } from '../types'

interface TeacherToolsPanelProps {
  linkedStudents: ManagedStudent[]
  sortedTeacherPrograms: ProgramRecord[]
  managedStudentForm: ManagedStudentCreateForm
  managedStudentMessage: SaveFeedback | null
  setManagedStudentForm: Dispatch<SetStateAction<ManagedStudentCreateForm>>
  onCreateManagedStudent: () => void
  onOpenTeacherProgram: (programId: string) => void
  onEditTeacherProgram: (programId: string) => void
  onDeleteProgram: (programId: string) => void
  getStudentUsernameFromEmail: (email: string) => string
}

export function TeacherToolsPanel({
  linkedStudents,
  sortedTeacherPrograms,
  managedStudentForm,
  managedStudentMessage,
  setManagedStudentForm,
  onCreateManagedStudent,
  onOpenTeacherProgram,
  onEditTeacherProgram,
  onDeleteProgram,
  getStudentUsernameFromEmail,
}: TeacherToolsPanelProps) {
  return (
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
              educationLevel: event.target.value as ManagedStudentCreateForm['educationLevel'],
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

      {managedStudentForm.educationLevel !== EducationLevel.Undergraduate ? (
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
            {(managedStudentForm.educationLevel ? EDUCATION_LEVELS[managedStudentForm.educationLevel] ?? [] : []).map((option) => (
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
              setManagedStudentForm((current) => ({
                ...current,
                examTrack: event.target.value as ManagedStudentCreateForm['examTrack'],
              }))
            }}
          >
            <option value="">Sınav seçiniz</option>
            <option value={ExamTrack.KPSSB}>{ExamTrack.KPSSB}</option>
            <option value={ExamTrack.MEBAGS}>{ExamTrack.MEBAGS}</option>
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
        <button type="button" className="primary" onClick={onCreateManagedStudent}>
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
            const detail = student.education_level === EducationLevel.Undergraduate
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
            onOpen={onOpenTeacherProgram}
            onEdit={onEditTeacherProgram}
            onDelete={onDeleteProgram}
          />
        </div>
      </div>
    </div>
  )
}

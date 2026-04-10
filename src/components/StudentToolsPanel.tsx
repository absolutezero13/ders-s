import { ProgramsList } from './ProgramsList'
import type { Profile, ProgramRecord } from '../types'

interface StudentToolsPanelProps {
  currentProfile: Profile | null
  linkedTeachers: Profile[]
  sortedStudentPrograms: ProgramRecord[]
  onOpenStudentProgram: (programId: string) => void
  onDeleteProgram: (programId: string) => void
  getStudentUsernameFromEmail: (email: string) => string
}

export function StudentToolsPanel({
  currentProfile,
  linkedTeachers,
  sortedStudentPrograms,
  onOpenStudentProgram,
  onDeleteProgram,
  getStudentUsernameFromEmail,
}: StudentToolsPanelProps) {
  return (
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
            onOpen={onOpenStudentProgram}
            onDelete={onDeleteProgram}
          />
        </div>
      </div>
    </div>
  )
}

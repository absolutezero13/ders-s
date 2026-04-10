import type { Dispatch, SetStateAction } from 'react'

import { DayCard } from '../components/DayCard'
import { ProgramMetaHeader } from '../components/ProgramMetaHeader'
import { QuestionTrackerTable } from '../components/QuestionTrackerTable'
import { getTopicsForLesson } from '../lib/program'
import { UserRole, type ProgramDraft, type ProgramRow, type QuestionTrackerRow, type SaveFeedback } from '../types'

interface WeeklySummaryItem {
  lesson: string
  count: number
}

interface EditorPageProps {
  draft: ProgramDraft
  setDraft: Dispatch<SetStateAction<ProgramDraft>>
  lessons: string[]
  weeklySummary: WeeklySummaryItem[]
  questionTrackerRows: QuestionTrackerRow[]
  saveFeedback: SaveFeedback | null
  currentRole: UserRole | null
  onGoBack: () => void
  onOpenAnalysis: () => void
  onSaveProgram: () => void
  onPrintProgram: () => void
  onRowChange: (dayIndex: number, rowIndex: number, field: keyof ProgramRow, value: string) => void
  onAddRow: (dayIndex: number) => void
  onRemoveRow: (dayIndex: number) => void
}

export function EditorPage({
  draft,
  setDraft,
  lessons,
  weeklySummary,
  questionTrackerRows,
  saveFeedback,
  currentRole,
  onGoBack,
  onOpenAnalysis,
  onSaveProgram,
  onPrintProgram,
  onRowChange,
  onAddRow,
  onRemoveRow,
}: EditorPageProps) {
  const isStudentMode = currentRole === UserRole.Student
  const isTeacherMode = currentRole === UserRole.Teacher

  return (
    <section>
      <ProgramMetaHeader
        schoolName={draft.schoolName}
        student={draft.student}
        teacher={draft.teacher}
        start={draft.start}
        end={draft.end}
      />

      <div className="week-layout">
        {draft.days.map((day, dayIndex) => (
          <DayCard
            key={day.title}
            day={day}
            dayIndex={dayIndex}
            lessons={lessons}
            getTopicsForLesson={(lesson) => getTopicsForLesson(draft, lesson)}
            onRowChange={onRowChange}
            onAddRow={onAddRow}
            onRemoveRow={onRemoveRow}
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
          <button type="button" className="secondary" onClick={onGoBack}>
            Geri
          </button>
        ) : null}

        {isTeacherMode ? (
          <button type="button" className="light" onClick={onOpenAnalysis}>
            Analizi Gör
          </button>
        ) : null}

        {!isStudentMode ? (
          <button type="button" className="light" onClick={onSaveProgram}>
            Programı Kaydet
          </button>
        ) : null}

        <button type="button" className="primary" onClick={onPrintProgram}>
          Yazdır / PDF
        </button>
      </div>
    </section>
  )
}

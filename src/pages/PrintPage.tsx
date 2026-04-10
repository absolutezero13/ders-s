import { ProgramMetaHeader } from '../components/ProgramMetaHeader'
import { QuestionTrackerTable } from '../components/QuestionTrackerTable'
import { UserRole, type ProgramDraft, type QuestionTrackerRow, type SaveFeedback } from '../types'

interface WeeklySummaryItem {
  lesson: string
  count: number
}

interface PrintPageProps {
  draft: ProgramDraft
  weeklySummary: WeeklySummaryItem[]
  questionTrackerRows: QuestionTrackerRow[]
  saveFeedback: SaveFeedback | null
  currentRole: UserRole | null
  onEdit: () => void
  onSaveProgram: () => void
  onPrint: () => void
  onReset: () => void
}

export function PrintPage({
  draft,
  weeklySummary,
  questionTrackerRows,
  saveFeedback,
  currentRole,
  onEdit,
  onSaveProgram,
  onPrint,
  onReset,
}: PrintPageProps) {
  const isStudentMode = currentRole === UserRole.Student

  return (
    <section>
      <ProgramMetaHeader
        schoolName={draft.schoolName}
        student={draft.student}
        teacher={draft.teacher}
        start={draft.start}
        end={draft.end}
      />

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
                      <td>{row.method === 'Soru Çözümü' && row.questionCount ? `${row.method} (${row.questionCount} soru)` : row.method}</td>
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
        <button type="button" className="secondary" onClick={onEdit}>
          Düzenle
        </button>

        {!isStudentMode ? (
          <button type="button" className="light" onClick={onSaveProgram}>
            Programı Kaydet
          </button>
        ) : null}

        <button type="button" className="primary" onClick={onPrint}>
          Yazdır
        </button>
        <button type="button" className="light" onClick={onReset}>
          Yeni
        </button>
      </div>
    </section>
  )
}

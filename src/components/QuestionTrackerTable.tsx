import type { QuestionTrackerRow } from '../types'

interface QuestionTrackerTableProps {
  rows: QuestionTrackerRow[]
}

export function QuestionTrackerTable({ rows }: QuestionTrackerTableProps) {
  if (!rows.length) {
    return null
  }

  return (
    <div className="question-tracker-page">
      <h3 className="tracker-title">Soru Takip Çizelgesi</h3>
      <p className="tracker-subtitle">
        Bu alan, programda soru çözümü olarak verilen ödevlerden otomatik oluşur.
      </p>

      <table className="tracker-table">
        <thead>
          <tr>
            <th style={{ width: 110 }}>Ders</th>
            <th>Konu</th>
            <th style={{ width: 72 }}>Hedef Soru</th>
            <th style={{ width: 62 }}>Çözülen</th>
            <th style={{ width: 56 }}>Doğru</th>
            <th style={{ width: 56 }}>Yanlış</th>
            <th style={{ width: 56 }}>Boş</th>
            <th style={{ width: 90 }}>Not</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={`${row.lesson}-${row.topic}`}>
              <td>{row.lesson}</td>
              <td>{row.topic}</td>
              <td>{row.questionCount}</td>
              <td className="is-blank"></td>
              <td className="is-blank"></td>
              <td className="is-blank"></td>
              <td className="is-blank"></td>
              <td className="is-blank"></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

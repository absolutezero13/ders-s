import { STUDY_METHODS, TIME_OPTIONS } from '../lib/program'
import type { ProgramDay, ProgramRow } from '../types'

interface DayCardProps {
  day: ProgramDay
  dayIndex: number
  lessons: string[]
  getTopicsForLesson: (lesson: string) => string[]
  onRowChange: (dayIndex: number, rowIndex: number, field: keyof ProgramRow, value: string) => void
  onAddRow: (dayIndex: number) => void
  onRemoveRow: (dayIndex: number) => void
}

export function DayCard({
  day,
  dayIndex,
  lessons,
  getTopicsForLesson,
  onRowChange,
  onAddRow,
  onRemoveRow,
}: DayCardProps) {
  return (
    <div className="day-card">
      <div className="day-header">
        <div className="day-title">{day.title}</div>

        <div className="controls no-print">
          <button type="button" className="icon-btn" onClick={() => onRemoveRow(dayIndex)}>
            −
          </button>
          <button type="button" className="icon-btn" onClick={() => onAddRow(dayIndex)}>
            +
          </button>
        </div>
      </div>

      <table className="day-table">
        <thead>
          <tr>
            <th style={{ width: 58 }}>Saat</th>
            <th style={{ width: 92 }}>Ders</th>
            <th>Konu</th>
            <th style={{ width: 88 }}>Yöntem</th>
          </tr>
        </thead>

        <tbody>
          {day.rows.map((row, rowIndex) => {
            const topics = getTopicsForLesson(row.lesson)

            return (
              <tr key={`${day.title}-${rowIndex}`}>
                <td>
                  <select
                    value={row.time}
                    onChange={(event) => {
                      onRowChange(dayIndex, rowIndex, 'time', event.target.value)
                    }}
                  >
                    <option value=""></option>
                    {TIME_OPTIONS.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </td>

                <td>
                  <select
                    value={row.lesson}
                    onChange={(event) => {
                      onRowChange(dayIndex, rowIndex, 'lesson', event.target.value)
                    }}
                  >
                    <option value=""></option>
                    {lessons.map((lesson) => (
                      <option key={lesson} value={lesson}>
                        {lesson}
                      </option>
                    ))}
                  </select>
                </td>

                <td>
                  <select
                    value={row.topic}
                    onChange={(event) => {
                      onRowChange(dayIndex, rowIndex, 'topic', event.target.value)
                    }}
                  >
                    <option value=""></option>
                    {topics.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </td>

                <td>
                  <select
                    value={row.method}
                    onChange={(event) => {
                      onRowChange(dayIndex, rowIndex, 'method', event.target.value)
                    }}
                  >
                    <option value=""></option>
                    {STUDY_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>

                  {row.method === 'Soru Çözümü' ? (
                    <input
                      className="question-count"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Soru"
                      value={row.questionCount}
                      onChange={(event) => {
                        onRowChange(dayIndex, rowIndex, 'questionCount', event.target.value)
                      }}
                    />
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

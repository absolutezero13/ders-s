import { formatDateTR, formatMonthYearTR, toInputDate } from '../lib/date'

interface CalendarModalProps {
  open: boolean
  start: string
  end: string
  viewDate: Date
  onClose: () => void
  onMonthChange: (step: number) => void
  onSelectDate: (value: string) => void
  onApply: () => void
}

const formatDisplayDate = (value: string) => (value ? formatDateTR(value) : 'Seçilmedi')

export function CalendarModal({
  open,
  start,
  end,
  viewDate,
  onClose,
  onMonthChange,
  onSelectDate,
  onApply,
}: CalendarModalProps) {
  if (!open) {
    return null
  }

  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1)
  const startWeekDay = (firstDay.getDay() + 6) % 7
  const gridStart = new Date(firstDay)
  gridStart.setDate(firstDay.getDate() - startWeekDay)

  return (
    <div
      className="calendar-modal no-print"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="calendar-card">
        <h3>Tarih Aralığı Seç</h3>

        <div className="calendar-status">
          <div className="calendar-chip">
            <strong>Başlangıç</strong>
            <span>{formatDisplayDate(start)}</span>
          </div>
          <div className="calendar-chip">
            <strong>Bitiş</strong>
            <span>{formatDisplayDate(end)}</span>
          </div>
        </div>

        <div className="calendar-nav">
          <button type="button" className="light" onClick={() => onMonthChange(-1)}>
            ‹
          </button>
          <div className="calendar-month-title">{formatMonthYearTR(viewDate)}</div>
          <button type="button" className="light" onClick={() => onMonthChange(1)}>
            ›
          </button>
        </div>

        <div className="calendar-weekdays">
          <div>Pzt</div>
          <div>Sal</div>
          <div>Çar</div>
          <div>Per</div>
          <div>Cum</div>
          <div>Cmt</div>
          <div>Paz</div>
        </div>

        <div className="calendar-days">
          {Array.from({ length: 42 }, (_, index) => {
            const day = new Date(gridStart)
            day.setDate(gridStart.getDate() + index)

            const value = toInputDate(day)
            const inCurrentMonth = day.getMonth() === viewDate.getMonth()
            const inRange = Boolean(start && end && value >= start && value <= end)

            return (
              <button
                key={value}
                type="button"
                className={[
                  'calendar-day',
                  !inCurrentMonth && 'is-muted',
                  inRange && 'is-in-range',
                  start === value && 'is-start',
                  end === value && 'is-end',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onSelectDate(value)}
              >
                {day.getDate()}
              </button>
            )
          })}
        </div>

        <div className="calendar-actions">
          <button type="button" className="light" onClick={onClose}>
            Kapat
          </button>
          <button type="button" className="primary" onClick={onApply}>
            Uygula
          </button>
        </div>
      </div>
    </div>
  )
}

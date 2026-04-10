import { formatProgramDateRange } from '../lib/date'
import type { ProgramRecord } from '../types'

interface ProgramsListProps {
  items: ProgramRecord[]
  emptyText: string
  onOpen: (programId: string) => void
  onEdit?: (programId: string) => void
  onDelete?: (programId: string) => void
}

export function ProgramsList({ items, emptyText, onOpen, onEdit, onDelete }: ProgramsListProps) {
  if (!items.length) {
    return <div className="link-chip">{emptyText}</div>
  }

  return (
    <>
      {items.map((item) => {
        const title = item.title || item.student_name || 'Program'
        const dateText = formatProgramDateRange(item.start_date, item.end_date)

        return (
          <div key={item.id} className="link-chip">
            <strong>{title}</strong>
            <br />
            {dateText}

            <div className="link-chip-actions">
              <button
                type="button"
                className="light"
                onClick={() => {
                  onOpen(item.id)
                }}
              >
                Programı Aç
              </button>

              {onEdit ? (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    onEdit(item.id)
                  }}
                >
                  Düzenle
                </button>
              ) : null}

              {onDelete ? (
                <button
                  type="button"
                  className="light"
                  onClick={() => {
                    onDelete(item.id)
                  }}
                >
                  Sil
                </button>
              ) : null}
            </div>
          </div>
        )
      })}
    </>
  )
}

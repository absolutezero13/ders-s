import { formatDateTR } from '../lib/date'

interface ProgramMetaHeaderProps {
  schoolName: string
  student: string
  teacher: string
  start: string
  end: string
}

export function ProgramMetaHeader({ schoolName, student, teacher, start, end }: ProgramMetaHeaderProps) {
  return (
    <div className="meta-header">
      <div className="meta-left">
        <div>{schoolName ? `Okul: ${schoolName}` : ''}</div>
        <div>{student ? `Öğrenci: ${student}` : ''}</div>
        <div className="meta-date">{start && end ? `Tarih: ${formatDateTR(start)} - ${formatDateTR(end)}` : ''}</div>
      </div>
      <div>{teacher ? `Hazırlayan: ${teacher}` : ''}</div>
    </div>
  )
}

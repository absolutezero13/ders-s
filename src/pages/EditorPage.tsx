import type { Dispatch, SetStateAction } from 'react'
import { useMemo, useState } from 'react'

import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded'
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded'
import { Box, Card, CardContent, IconButton, TextField, Typography } from '@mui/material'

import { DayCard } from '../components/DayCard'
import { ProgramMetaHeader } from '../components/ProgramMetaHeader'
import { QuestionTrackerTable } from '../components/QuestionTrackerTable'
import { getTopicsForLesson } from '../lib/program'
import { UserRole, type ProgramDraft, type ProgramRow, type QuestionTrackerRow } from '../types'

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
  currentRole: UserRole | null
  onRowChange: (dayIndex: number, rowIndex: number, field: keyof ProgramRow, value: string) => void
  onAddRow: (dayIndex: number) => void
  onRemoveRow: (dayIndex: number) => void
}

// Group days into chunks of 7 (one week per page)
function chunkByWeek<T>(arr: T[]): T[][] {
  const result: T[][] = []
  for (let i = 0; i < arr.length; i += 7) {
    result.push(arr.slice(i, i + 7))
  }
  return result
}

// Extract short date label from day title like "Cuma 10.04.2026" → "10 Nis"
const MONTH_ABBR = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara']
function shortDate(title: string): string {
  const match = title.match(/(\d{2})\.(\d{2})\.\d{4}/)
  if (!match) return ''
  const day = match[1].replace(/^0/, '')
  const month = MONTH_ABBR[parseInt(match[2], 10) - 1] ?? ''
  return `${day} ${month}`
}

export function EditorPage({
  draft,
  setDraft,
  lessons,
  weeklySummary,
  questionTrackerRows,
  onRowChange,
  onAddRow,
  onRemoveRow,
}: EditorPageProps) {
  const [activeWeek, setActiveWeek] = useState(0)
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('right')
  const [animKey, setAnimKey] = useState(0)

  const goNext = () => {
    setSlideDir('right')
    setAnimKey((k) => k + 1)
    setActiveWeek((w) => Math.min(weeks.length - 1, w + 1))
  }

  const goPrev = () => {
    setSlideDir('left')
    setAnimKey((k) => k + 1)
    setActiveWeek((w) => Math.max(0, w - 1))
  }

  const weeks = useMemo(() => chunkByWeek(draft.days), [draft.days])
  const safeWeek = Math.min(activeWeek, Math.max(0, weeks.length - 1))
  const currentWeekDays = weeks[safeWeek] ?? []

  // Week date range label
  const weekLabel = useMemo(() => {
    if (!currentWeekDays.length) return ''
    const first = shortDate(currentWeekDays[0].title)
    const last = shortDate(currentWeekDays[currentWeekDays.length - 1].title)
    return first === last ? first : `${first} – ${last}`
  }, [currentWeekDays])

  // Global day index of the first day in this week (for onRowChange/onAddRow/onRemoveRow)
  const weekStartIndex = safeWeek * 7

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <ProgramMetaHeader
        schoolName={draft.schoolName}
        student={draft.student}
        teacher={draft.teacher}
        start={draft.start}
        end={draft.end}
      />

      {draft.days.length > 0 ? (
        <>
          {/* Week navigation */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <IconButton
              size="small"
              onClick={goPrev}
              disabled={safeWeek === 0}
              sx={{ border: '1px solid', borderColor: 'divider' }}
            >
              <ArrowBackIosNewRoundedIcon fontSize="small" />
            </IconButton>

            <Box sx={{ textAlign: 'center', minWidth: 160 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {weeks.length > 1 ? `Hafta ${safeWeek + 1} / ${weeks.length}` : 'Hafta'}
              </Typography>
              <Typography variant="body2" color="text.secondary">{weekLabel}</Typography>
            </Box>

            <IconButton
              size="small"
              onClick={goNext}
              disabled={safeWeek === weeks.length - 1}
              sx={{ border: '1px solid', borderColor: 'divider' }}
            >
              <ArrowForwardIosRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* 2-per-row day grid */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            {currentWeekDays.map((day, localIndex) => {
              const globalIndex = weekStartIndex + localIndex
              return (
                <DayCard
                  key={day.title}
                  day={day}
                  dayIndex={globalIndex}
                  lessons={lessons}
                  getTopicsForLesson={(lesson) => getTopicsForLesson(draft, lesson)}
                  onRowChange={onRowChange}
                  onAddRow={onAddRow}
                  onRemoveRow={onRemoveRow}
                />
              )
            })}
          </Box>

          {/* Notes + summary at the bottom */}
          <Card variant="outlined" sx={{ borderRadius: 1.25 }}>
            <CardContent>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Ders Özeti
                  </Typography>
                  <Box sx={{ display: 'grid', gap: 0.75 }}>
                    {weeklySummary.length ? weeklySummary.map((item) => (
                      <Typography key={item.lesson} variant="body2">
                        {item.lesson}: <strong>{item.count}</strong> ders saati
                      </Typography>
                    )) : (
                      <Typography variant="body2" color="text.secondary">Henüz ders seçilmedi.</Typography>
                    )}
                  </Box>
                </Box>

                <TextField
                  label="Programa dair notlar"
                  value={draft.notes}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, notes: event.target.value }))
                  }
                  multiline
                  minRows={4}
                  fullWidth
                />
              </Box>
            </CardContent>
          </Card>
        </>
      ) : null}

      {draft.includeQuestionTracker && questionTrackerRows.length ? (
        <QuestionTrackerTable rows={questionTrackerRows} />
      ) : null}
    </Box>
  )
}

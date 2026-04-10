import type { Dispatch, SetStateAction } from 'react'

import AnalyticsRoundedIcon from '@mui/icons-material/AnalyticsRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import SaveRoundedIcon from '@mui/icons-material/SaveRounded'
import { Alert, Box, Button, Card, CardContent, TextField, Typography } from '@mui/material'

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
    <Box sx={{ display: 'grid', gap: 3 }}>
      <ProgramMetaHeader
        schoolName={draft.schoolName}
        student={draft.student}
        teacher={draft.teacher}
        start={draft.start}
        end={draft.end}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'repeat(3, minmax(0, 1fr))' }, gap: 2.5, alignItems: 'start' }}>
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
          <Card variant="outlined" sx={{ borderRadius: 4 }}>
            <CardContent>
              <Box sx={{ display: 'grid', gap: 2.5 }}>
                <Box>
                  <Typography variant="h6" sx={{ mb: 1 }}>Çalışma Alanı</Typography>
                  <Typography variant="body2" color="text.secondary">Haftalık özeti görün ve programa dair notlarınızı ekleyin.</Typography>
                </Box>

                <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: 'grey.50' }}>
                  <CardContent>
                    <Typography variant="overline" color="text.secondary">Ders Özeti</Typography>
                    <Box sx={{ display: 'grid', gap: 0.75, mt: 1 }}>
                      {weeklySummary.length ? weeklySummary.map((item) => (
                        <Typography key={item.lesson}>{item.lesson}: {item.count} ders saati</Typography>
                      )) : <Typography color="text.secondary">Henüz ders seçilmedi.</Typography>}
                    </Box>
                  </CardContent>
                </Card>

                <TextField
                  label="Programa dair notlar"
                  value={draft.notes}
                  onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                  multiline
                  minRows={8}
                  fullWidth
                />
              </Box>
            </CardContent>
          </Card>
        ) : null}
      </Box>

      {draft.includeQuestionTracker && questionTrackerRows.length ? <QuestionTrackerTable rows={questionTrackerRows} /> : null}

      {saveFeedback ? <Alert severity={saveFeedback.type === 'success' ? 'success' : 'error'}>{saveFeedback.message}</Alert> : null}

      <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap' }} className="no-print">
        {!isStudentMode ? (
          <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={onGoBack}>
            Geri
          </Button>
        ) : null}

        {isTeacherMode ? (
          <Button variant="outlined" startIcon={<AnalyticsRoundedIcon />} onClick={onOpenAnalysis}>
            Analizi Gör
          </Button>
        ) : null}

        {!isStudentMode ? (
          <Button variant="outlined" startIcon={<SaveRoundedIcon />} onClick={onSaveProgram}>
            Programı Kaydet
          </Button>
        ) : null}

        <Button variant="contained" startIcon={<PrintRoundedIcon />} onClick={onPrintProgram}>
          Yazdır / PDF
        </Button>
      </Box>
    </Box>
  )
}

import type { Dispatch, SetStateAction } from 'react'

import AnalyticsRoundedIcon from '@mui/icons-material/AnalyticsRounded'
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded'
import EventRoundedIcon from '@mui/icons-material/EventRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'

import { ProgramsList } from '../components/ProgramsList'
import { formatDateTR } from '../lib/date'
import { EDUCATION_LEVEL_OPTIONS, EDUCATION_LEVELS, STUDY_FIELD_OPTIONS } from '../data/legacy'
import { EducationLevel, ExamTrack, type ManagedStudent, type ProgramDraft, type ProgramRecord } from '../types'

interface SetupPageProps {
  draft: ProgramDraft
  setDraft: Dispatch<SetStateAction<ProgramDraft>>
  setupError: string
  showTeacherStudentPicker: boolean
  linkedStudents: ManagedStudent[]
  selectedStudentId: string
  showSelectedStudentPrograms: boolean
  sortedTeacherPrograms: ProgramRecord[]
  onGoNext: () => void
  onOpenCalendar: () => void
  onTeacherStudentChange: (studentId: string) => void
  onToggleSelectedStudentPrograms: () => void
  onOpenAnalysis: () => void
  onDeleteSelectedStudent: () => void
  onOpenTeacherProgram: (programId: string) => void
  onEditTeacherProgram: (programId: string) => void
}

export function SetupPage({
  draft,
  setDraft,
  setupError,
  showTeacherStudentPicker,
  linkedStudents,
  selectedStudentId,
  showSelectedStudentPrograms,
  sortedTeacherPrograms,
  onGoNext,
  onOpenCalendar,
  onTeacherStudentChange,
  onToggleSelectedStudentPrograms,
  onOpenAnalysis,
  onDeleteSelectedStudent,
  onOpenTeacherProgram,
  onEditTeacherProgram,
}: SetupPageProps) {
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' }, gap: 3 }}>
        <Card variant="outlined" sx={{ borderRadius: 4 }}>
          <CardContent>
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Box>
                <Typography variant="h5" sx={{ mb: 1 }}>Program Kurulumu</Typography>
                <Typography color="text.secondary">Öğrenci bilgilerini, düzeyini ve çalışma kapsamını belirleyin.</Typography>
              </Box>

              <TextField
                label="Okul Adı"
                value={draft.schoolName}
                onChange={(event) => setDraft((current) => ({ ...current, schoolName: event.target.value }))}
                fullWidth
              />

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                <TextField
                  label="Öğretmen Adı Soyadı"
                  value={draft.teacher}
                  onChange={(event) => setDraft((current) => ({ ...current, teacher: event.target.value }))}
                  fullWidth
                />

                <TextField
                  label="Öğrenci Adı Soyadı"
                  value={draft.student}
                  onChange={(event) => setDraft((current) => ({ ...current, student: event.target.value }))}
                  fullWidth
                />
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                <TextField
                  select
                  label="Kademe"
                  value={draft.educationLevel}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      educationLevel: event.target.value as ProgramDraft['educationLevel'],
                      classLevel: '',
                      examTrack: '',
                      studyField: '',
                    }))
                  }}
                  fullWidth
                >
                  <MenuItem value="">Kademe seçiniz</MenuItem>
                  {EDUCATION_LEVEL_OPTIONS.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>

                {draft.educationLevel !== EducationLevel.Undergraduate ? (
                  <TextField
                    select
                    label="Sınıf"
                    value={draft.classLevel}
                    onChange={(event) => {
                      setDraft((current) => ({
                        ...current,
                        classLevel: event.target.value,
                        examTrack: current.classLevel !== event.target.value ? '' : current.examTrack,
                        studyField: current.classLevel !== event.target.value ? '' : current.studyField,
                      }))
                    }}
                    fullWidth
                  >
                    <MenuItem value="">{draft.educationLevel ? 'Sınıf seçiniz' : 'Önce kademe seçiniz'}</MenuItem>
                    {(draft.educationLevel ? EDUCATION_LEVELS[draft.educationLevel] ?? [] : []).map((option) => (
                      <MenuItem key={option} value={option}>{option}</MenuItem>
                    ))}
                  </TextField>
                ) : (
                  <Box />
                )}
              </Box>

              {(draft.educationLevel === EducationLevel.Undergraduate || draft.classLevel === '12. Sınıf') ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                  <TextField
                    select
                    label={draft.educationLevel === EducationLevel.Undergraduate ? 'Sınav' : '12. Sınıf Alanı'}
                    value={draft.examTrack}
                    onChange={(event) => {
                      setDraft((current) => ({
                        ...current,
                        examTrack: event.target.value as ProgramDraft['examTrack'],
                        studyField:
                          event.target.value === ExamTrack.AYT || event.target.value === ExamTrack.TYTAndAYT
                            ? current.studyField
                            : '',
                      }))
                    }}
                    fullWidth
                  >
                    <MenuItem value="">{draft.educationLevel === EducationLevel.Undergraduate ? 'Sınav seçiniz' : 'Alan seçiniz'}</MenuItem>
                    {(draft.educationLevel === EducationLevel.Undergraduate
                      ? [ExamTrack.KPSSB, ExamTrack.MEBAGS]
                      : [ExamTrack.TYT, ExamTrack.AYT, ExamTrack.TYTAndAYT]).map((option) => (
                      <MenuItem key={option} value={option}>{option}</MenuItem>
                    ))}
                  </TextField>

                  {draft.educationLevel !== EducationLevel.Undergraduate && (draft.examTrack === ExamTrack.AYT || draft.examTrack === ExamTrack.TYTAndAYT) ? (
                    <TextField
                      select
                      label="Alan"
                      value={draft.studyField}
                      onChange={(event) => setDraft((current) => ({ ...current, studyField: event.target.value as ProgramDraft['studyField'] }))}
                      fullWidth
                    >
                      <MenuItem value="">Alan seçiniz</MenuItem>
                      {STUDY_FIELD_OPTIONS.map((option) => (
                        <MenuItem key={option} value={option}>{option}</MenuItem>
                      ))}
                    </TextField>
                  ) : <Box />}
                </Box>
              ) : null}

              <FormControlLabel
                control={<Checkbox checked={draft.includeQuestionTracker} onChange={(event) => setDraft((current) => ({ ...current, includeQuestionTracker: event.target.checked }))} />}
                label="Soru takip çizelgesi oluştur"
              />
            </Box>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 4 }}>
          <CardContent>
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>Tarih ve Geçiş</Typography>
                <Typography color="text.secondary">Program aralığını seçin ve düzenleme ekranına geçin.</Typography>
              </Box>

              <TextField
                label="Tarih Aralığı"
                value={draft.start && draft.end ? `${formatDateTR(draft.start)} - ${formatDateTR(draft.end)}` : ''}
                placeholder="Tarih aralığını seçiniz"
                slotProps={{ input: { readOnly: true } }}
                fullWidth
              />

              <Button variant="outlined" startIcon={<EventRoundedIcon />} onClick={onOpenCalendar}>
                Tarih Seç
              </Button>

              <Button size="large" variant="contained" onClick={onGoNext}>
                Devam
              </Button>

              {setupError ? <Alert severity="error">{setupError}</Alert> : null}

              {showTeacherStudentPicker ? (
                <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: 'grey.50' }}>
                  <CardContent>
                    <Box sx={{ display: 'grid', gap: 1.5 }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Kayıtlı Öğrenci Sekmesi</Typography>
                        <Typography variant="body2" color="text.secondary">Kayıtlı bir öğrenci seçip doğrudan programlarına veya analizine gidebilirsiniz.</Typography>
                      </Box>

                      <TextField
                        select
                        label="Kayıtlı Öğrenci"
                        value={selectedStudentId}
                        onChange={(event) => onTeacherStudentChange(event.target.value)}
                        fullWidth
                      >
                        <MenuItem value="">Öğrenci seçiniz</MenuItem>
                        {linkedStudents.map((student) => {
                          const suffix = student.education_level === EducationLevel.Undergraduate
                            ? ''
                            : ` • ${[student.class_level, student.education_level].filter(Boolean).join(' / ')}`

                          return (
                            <MenuItem key={student.id} value={student.id}>
                              {student.full_name || 'Öğrenci'}{suffix}
                            </MenuItem>
                          )
                        })}
                      </TextField>

                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button variant="outlined" startIcon={<VisibilityRoundedIcon />} onClick={onToggleSelectedStudentPrograms}>
                          {showSelectedStudentPrograms ? 'Programları Gizle' : 'Programları Gör'}
                        </Button>
                        <Button variant="outlined" startIcon={<AnalyticsRoundedIcon />} onClick={onOpenAnalysis}>
                          Analize Git
                        </Button>
                        <Button color="error" variant="text" startIcon={<DeleteForeverRoundedIcon />} onClick={onDeleteSelectedStudent}>
                          Kalıcı Sil
                        </Button>
                      </Box>

                      {showSelectedStudentPrograms ? (
                        <ProgramsList
                          items={sortedTeacherPrograms}
                          emptyText="Seçili öğrenci için kayıtlı program yok."
                          onOpen={onOpenTeacherProgram}
                          onEdit={onEditTeacherProgram}
                        />
                      ) : null}
                    </Box>
                  </CardContent>
                </Card>
              ) : null}
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}

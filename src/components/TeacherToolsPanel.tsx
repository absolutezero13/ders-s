import type { Dispatch, SetStateAction } from 'react'

import GroupRoundedIcon from '@mui/icons-material/GroupRounded'
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded'
import { Alert, Box, Button, Card, CardContent, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material'

import { ProgramsList } from './ProgramsList'
import { EDUCATION_LEVEL_OPTIONS, EDUCATION_LEVELS } from '../data/legacy'
import { EducationLevel, ExamTrack, type ManagedStudent, type ManagedStudentCreateForm, type ProgramRecord, type SaveFeedback } from '../types'

interface TeacherToolsPanelProps {
  linkedStudents: ManagedStudent[]
  sortedTeacherPrograms: ProgramRecord[]
  managedStudentForm: ManagedStudentCreateForm
  managedStudentMessage: SaveFeedback | null
  setManagedStudentForm: Dispatch<SetStateAction<ManagedStudentCreateForm>>
  onCreateManagedStudent: () => void
  onOpenTeacherProgram: (programId: string) => void
  onEditTeacherProgram: (programId: string) => void
  onDeleteProgram: (programId: string) => void
  getStudentUsernameFromEmail: (email: string) => string
}

export function TeacherToolsPanel({
  linkedStudents,
  sortedTeacherPrograms,
  managedStudentForm,
  managedStudentMessage,
  setManagedStudentForm,
  onCreateManagedStudent,
  onOpenTeacherProgram,
  onEditTeacherProgram,
  onDeleteProgram,
  getStudentUsernameFromEmail,
}: TeacherToolsPanelProps) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 1.25 }}>
      <CardContent>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonAddAltRoundedIcon />
              Öğretmen Paneli
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Öğrenci hesaplarını oluşturun ve seçili öğrencinin kayıtlı programlarını yönetin.
            </Typography>
          </Box>

          <Stack spacing={2}>
            <TextField
              label="Ad Soyad"
              value={managedStudentForm.fullName}
              onChange={(event) => setManagedStudentForm((current) => ({ ...current, fullName: event.target.value }))}
              fullWidth
            />

            <TextField
              select
              label="Kademe"
              value={managedStudentForm.educationLevel}
              onChange={(event) => {
                setManagedStudentForm((current) => ({
                  ...current,
                  educationLevel: event.target.value as ManagedStudentCreateForm['educationLevel'],
                  classLevel: '',
                  examTrack: '',
                }))
              }}
              fullWidth
            >
              <MenuItem value="">Kademe seçiniz</MenuItem>
              {EDUCATION_LEVEL_OPTIONS.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>

            {managedStudentForm.educationLevel !== EducationLevel.Undergraduate ? (
              <TextField
                select
                label="Sınıf"
                value={managedStudentForm.classLevel}
                onChange={(event) => setManagedStudentForm((current) => ({ ...current, classLevel: event.target.value }))}
                fullWidth
              >
                <MenuItem value="">{managedStudentForm.educationLevel ? 'Sınıf seçiniz' : 'Önce kademe seçiniz'}</MenuItem>
                {(managedStudentForm.educationLevel ? EDUCATION_LEVELS[managedStudentForm.educationLevel] ?? [] : []).map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>
            ) : (
              <TextField
                select
                label="Sınav"
                value={managedStudentForm.examTrack}
                onChange={(event) => {
                  setManagedStudentForm((current) => ({
                    ...current,
                    examTrack: event.target.value as ManagedStudentCreateForm['examTrack'],
                  }))
                }}
                fullWidth
              >
                <MenuItem value="">Sınav seçiniz</MenuItem>
                <MenuItem value={ExamTrack.KPSSB}>{ExamTrack.KPSSB}</MenuItem>
                <MenuItem value={ExamTrack.MEBAGS}>{ExamTrack.MEBAGS}</MenuItem>
              </TextField>
            )}

            <TextField
              label="Şifre"
              type="password"
              value={managedStudentForm.password}
              onChange={(event) => setManagedStudentForm((current) => ({ ...current, password: event.target.value }))}
              fullWidth
            />

            <Button variant="contained" onClick={onCreateManagedStudent}>
              Öğrenciyi Oluştur
            </Button>

            {managedStudentMessage ? <Alert severity={managedStudentMessage.type === 'success' ? 'success' : 'error'}>{managedStudentMessage.message}</Alert> : null}
          </Stack>

          <Divider />

          <Stack spacing={1.5}>
            <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
              <GroupRoundedIcon fontSize="small" />
              Bağlı Öğrenciler
            </Typography>

            <Stack spacing={1.25}>
              {linkedStudents.length ? linkedStudents.map((student) => {
                const detail = student.education_level === EducationLevel.Undergraduate
                  ? 'Lisans öğrencisi'
                  : [student.class_level, student.education_level].filter(Boolean).join(' / ')
                const username = getStudentUsernameFromEmail(student.email || '')

                return (
                  <Card key={student.id} variant="outlined">
                    <CardContent sx={{ py: 1.75 }}>
                      <Typography sx={{ fontWeight: 700 }}>{student.full_name || 'Öğrenci'}</Typography>
                      <Typography variant="body2" color="text.secondary">{detail || '-'}</Typography>
                      {username ? <Typography variant="body2" color="text.secondary">Kullanıcı adı: {username}</Typography> : null}
                    </CardContent>
                  </Card>
                )
              }) : <Typography color="text.secondary">Henüz bağlı öğrenci yok.</Typography>}
            </Stack>
          </Stack>

          <Divider />

          <Stack spacing={1.5}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Seçili Öğrencinin Programları</Typography>
            <ProgramsList
              items={sortedTeacherPrograms}
              emptyText="Seçili öğrenci için kayıtlı program yok."
              onOpen={onOpenTeacherProgram}
              onEdit={onEditTeacherProgram}
              onDelete={onDeleteProgram}
            />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded'
import SupervisorAccountRoundedIcon from '@mui/icons-material/SupervisorAccountRounded'
import { Card, CardContent, Stack, Typography } from '@mui/material'

import { ProgramsList } from './ProgramsList'
import type { Profile, ProgramRecord } from '../types'

interface StudentToolsPanelProps {
  currentProfile: Profile | null
  linkedTeachers: Profile[]
  sortedStudentPrograms: ProgramRecord[]
  onOpenStudentProgram: (programId: string) => void
  onDeleteProgram: (programId: string) => void
  getStudentUsernameFromEmail: (email: string) => string
}

export function StudentToolsPanel({
  currentProfile,
  linkedTeachers,
  sortedStudentPrograms,
  onOpenStudentProgram,
  onDeleteProgram,
  getStudentUsernameFromEmail,
}: StudentToolsPanelProps) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 4 }}>
      <CardContent>
        <Stack spacing={3}>
          <div>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Öğrenci Paneli</Typography>
            <Typography variant="body2" color="text.secondary">Kayıtlı programlarınıza ve bağlı öğretmen bilgilerine buradan ulaşabilirsiniz.</Typography>
          </div>

          <Stack spacing={1.25}>
            {linkedTeachers.length ? linkedTeachers.map((teacher) => (
              <Card key={teacher.id} variant="outlined">
                <CardContent sx={{ py: 1.75 }}>
                  <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
                    <SupervisorAccountRoundedIcon fontSize="small" />
                    {teacher.full_name || teacher.email || 'Öğretmen'}
                  </Typography>
                </CardContent>
              </Card>
            )) : (
              <Typography color="text.secondary">Henüz bağlı öğretmen görünmüyor.</Typography>
            )}

            {currentProfile ? (
              <Card variant="outlined">
                <CardContent sx={{ py: 1.75 }}>
                  <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
                    <BadgeRoundedIcon fontSize="small" />
                    Kullanıcı adı: {getStudentUsernameFromEmail(currentProfile.email || '') || '-'}
                  </Typography>
                </CardContent>
              </Card>
            ) : null}
          </Stack>

          <Stack spacing={1.5}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Kaydedilmiş Programlarınız</Typography>
            <ProgramsList
              items={sortedStudentPrograms}
              emptyText="Kayıtlı program bulunmuyor."
              onOpen={onOpenStudentProgram}
              onDelete={onDeleteProgram}
            />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

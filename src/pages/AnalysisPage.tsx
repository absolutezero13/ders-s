import { AnalysisBoard } from '../components/AnalysisBoard'
import { AppStep, type LessonProgressEntry, type ManagedStudent } from '../types'

interface AnalysisPageProps {
  student: ManagedStudent | null
  programCount: number
  lessons: LessonProgressEntry[]
  selectedLesson: string
  emptyMessage: string
  analysisReturnStep: AppStep
  onLessonChange: (lesson: string) => void
  onToggleCompleted: (lesson: string, topic: string, checked: boolean) => void
  onSaveAnalysis: () => void
  onPrintAnalysis: () => void
  onBack: (step: AppStep) => void
}

export function AnalysisPage({
  student,
  programCount,
  lessons,
  selectedLesson,
  emptyMessage,
  analysisReturnStep,
  onLessonChange,
  onToggleCompleted,
  onSaveAnalysis,
  onPrintAnalysis,
  onBack,
}: AnalysisPageProps) {
  return (
    <section>
      <AnalysisBoard
        student={student}
        programCount={programCount}
        lessons={lessons}
        selectedLesson={selectedLesson}
        onLessonChange={onLessonChange}
        onToggleCompleted={onToggleCompleted}
        emptyMessage={emptyMessage}
      />

      <div className="actions no-print">
        <button type="button" className="light" onClick={onSaveAnalysis}>
          Analizi Kaydet
        </button>
        <button type="button" className="primary" onClick={onPrintAnalysis}>
          Yazdır / PDF
        </button>
        <button type="button" className="secondary" onClick={() => onBack(analysisReturnStep || AppStep.Editor)}>
          Programa Dön
        </button>
      </div>
    </section>
  )
}

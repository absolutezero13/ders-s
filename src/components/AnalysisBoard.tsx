import type { CSSProperties } from 'react'

import { buildAnalysisMeta, formatAnalysisDate } from '../lib/analysis'
import type { LessonProgressEntry, ManagedStudent } from '../types'

interface AnalysisBoardProps {
  student: ManagedStudent | null
  programCount: number
  lessons: LessonProgressEntry[]
  selectedLesson: string
  onLessonChange: (lesson: string) => void
  onToggleCompleted: (lesson: string, topic: string, checked: boolean) => void
  emptyMessage: string
}

type LessonStyleVars = CSSProperties & {
  '--lesson-accent': string
  '--lesson-soft': string
  '--lesson-border': string
  '--lesson-badge-bg': string
  '--lesson-badge-text': string
}

const getLessonColorPalette = (lessonName: string) => {
  const lesson = lessonName.toLocaleLowerCase('tr-TR')

  if (/matematik|geometri/.test(lesson)) {
    return { accent: '#2563eb', soft: '#eff6ff', border: '#bfdbfe', badgeBg: '#dbeafe', badgeText: '#1d4ed8' }
  }

  if (/türkçe|edebiyat/.test(lesson)) {
    return { accent: '#ea580c', soft: '#fff7ed', border: '#fdba74', badgeBg: '#ffedd5', badgeText: '#c2410c' }
  }

  if (/fizik/.test(lesson)) {
    return { accent: '#0f766e', soft: '#f0fdfa', border: '#99f6e4', badgeBg: '#ccfbf1', badgeText: '#115e59' }
  }

  if (/kimya/.test(lesson)) {
    return { accent: '#0e7490', soft: '#ecfeff', border: '#a5f3fc', badgeBg: '#cffafe', badgeText: '#155e75' }
  }

  if (/biyoloji/.test(lesson)) {
    return { accent: '#15803d', soft: '#f0fdf4', border: '#86efac', badgeBg: '#dcfce7', badgeText: '#166534' }
  }

  if (/tarih/.test(lesson)) {
    return { accent: '#b45309', soft: '#fffbeb', border: '#fcd34d', badgeBg: '#fef3c7', badgeText: '#92400e' }
  }

  if (/coğrafya/.test(lesson)) {
    return { accent: '#92400e', soft: '#fff7ed', border: '#fdba74', badgeBg: '#ffedd5', badgeText: '#9a3412' }
  }

  if (/ingilizce/.test(lesson)) {
    return { accent: '#0891b2', soft: '#ecfeff', border: '#a5f3fc', badgeBg: '#cffafe', badgeText: '#0e7490' }
  }

  if (/din|felsefe/.test(lesson)) {
    return { accent: '#475467', soft: '#f8fafc', border: '#cbd5e1', badgeBg: '#e2e8f0', badgeText: '#334155' }
  }

  return { accent: '#2e90fa', soft: '#eef4ff', border: '#bfd6ff', badgeBg: '#dbeafe', badgeText: '#1d4ed8' }
}

export function AnalysisBoard({
  student,
  programCount,
  lessons,
  selectedLesson,
  onLessonChange,
  onToggleCompleted,
  emptyMessage,
}: AnalysisBoardProps) {
  const lessonNames = lessons.map((lesson) => lesson.lesson)
  const visibleLessons = selectedLesson
    ? lessons.filter((lesson) => lesson.lesson === selectedLesson)
    : lessons
  const allTopics = visibleLessons.flatMap((lesson) => lesson.topics)
  const overallCoverageRate = allTopics.length
    ? Math.round(allTopics.reduce((sum, topic) => sum + topic.progressRate, 0) / allTopics.length)
    : 0
  const totalQuestions = visibleLessons.reduce((sum, lesson) => sum + lesson.totalQuestionCount, 0)
  const metaText = student ? buildAnalysisMeta(student, selectedLesson) : emptyMessage

  return (
    <>
      <div className="analysis-hero">
        <div>
          <h2>Öğrenci İlerleme Analizi</h2>
          <p>{metaText}</p>
        </div>

        <div className="analysis-filter">
          <label htmlFor="analysisLessonSelect">Ders Seç</label>
          <select
            id="analysisLessonSelect"
            value={selectedLesson}
            onChange={(event) => {
              onLessonChange(event.target.value)
            }}
          >
            <option value="">Tüm Dersler</option>
            {lessonNames.map((lesson) => (
              <option key={lesson} value={lesson}>
                {lesson}
              </option>
            ))}
          </select>
        </div>

        {student && visibleLessons.length ? (
          <div className="progress-summary">
            <div className="progress-stat">
              <strong>{programCount}</strong>
              <span>Kayıtlı Program</span>
            </div>
            <div className="progress-stat">
              <strong>%{overallCoverageRate}</strong>
              <span>Genel İlerleme</span>
            </div>
            <div className="progress-stat">
              <strong>{totalQuestions}</strong>
              <span>Toplam Soru</span>
            </div>
            <div className="progress-stat">
              <strong>{visibleLessons.length}</strong>
              <span>Takip Edilen Ders</span>
            </div>
          </div>
        ) : null}
      </div>

      {student && visibleLessons.length ? (
        <div className="analysis-board">
          {visibleLessons.map((lesson) => {
            const palette = getLessonColorPalette(lesson.lesson)
            const lessonStyle: LessonStyleVars = {
              '--lesson-accent': palette.accent,
              '--lesson-soft': palette.soft,
              '--lesson-border': palette.border,
              '--lesson-badge-bg': palette.badgeBg,
              '--lesson-badge-text': palette.badgeText,
            }

            return (
              <div key={lesson.lesson} className="analysis-lesson" style={lessonStyle}>
                <div className="analysis-lesson-top">
                  <div>
                    <h3>{lesson.lesson}</h3>
                    <div className="mini-muted">
                      {lesson.completedTopicCount} / {lesson.topics.length} konuya temas edildi
                    </div>
                  </div>

                  <div className="progress-badge">%{lesson.lessonRate} ilerleme</div>
                </div>

                <div className="progress-meter">
                  <span style={{ width: `${Math.max(lesson.lessonRate, lesson.lessonRate ? 6 : 0)}%` }}></span>
                </div>

                <div className="progress-meta">
                  <div>
                    <strong>{lesson.totalQuestionCount}</strong>
                    çözülen soru
                  </div>
                  <div>
                    <strong>{lesson.topics.length}</strong>
                    toplam konu
                  </div>
                  <div>
                    <strong>{lesson.completedTopicCount}</strong>
                    çalışılan konu
                  </div>
                  <div>
                    <strong>%{lesson.lessonRate}</strong>
                    ortalama ilerleme
                  </div>
                </div>

                <table className="analysis-topic-table">
                  <thead>
                    <tr>
                      <th>Konu</th>
                      <th>Yöntemler</th>
                      <th>Soru</th>
                      <th>Son Çalışma</th>
                      <th>Bitti</th>
                      <th>İlerleme</th>
                    </tr>
                  </thead>

                  <tbody>
                    {lesson.topics.map((topic) => (
                      <tr
                        key={`${lesson.lesson}-${topic.topic}`}
                        className={[
                          'analysis-topic-row',
                          topic.progressRate === 100
                            ? 'is-complete'
                            : topic.progressRate === 0
                              ? 'is-zero'
                              : 'is-progress',
                        ].join(' ')}
                      >
                        <td>
                          <strong>{topic.topic}</strong>
                        </td>
                        <td>
                          <div className="analysis-methods">
                            {Object.entries(topic.methods).map(([method, count]) => (
                              <span
                                key={`${topic.topic}-${method}`}
                                className={`analysis-method-tag${count > 0 ? '' : ' is-empty'}`}
                              >
                                {count > 0 ? `${method} x${count}` : method}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>{topic.questionTotal}</td>
                        <td>{formatAnalysisDate(topic.lastWorkedAt)}</td>
                        <td>
                          <label className="analysis-check">
                            <input
                              type="checkbox"
                              checked={topic.isCompleted}
                              onChange={(event) => {
                                onToggleCompleted(lesson.lesson, topic.topic, event.target.checked)
                              }}
                            />
                            <span>Bitti</span>
                          </label>
                        </td>
                        <td className="analysis-progress-cell">
                          <div className="analysis-progress-track">
                            <span style={{ width: `${Math.max(topic.progressRate, topic.progressRate ? 6 : 0)}%` }}></span>
                          </div>
                          %{topic.progressRate}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="analysis-board">
          <div className="progress-empty">{emptyMessage}</div>
        </div>
      )}
    </>
  )
}

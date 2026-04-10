import legacyHtml from '../../legacy.html?raw'

import type { TopicMap } from '../types'

type TopicLibrary = Record<string, TopicMap>
type EducationLevelsMap = Record<string, string[]>

const LEGACY_SOURCE = legacyHtml

const CLOSE_CHAR_BY_OPEN_CHAR: Record<string, string> = {
  '{': '}',
  '[': ']',
}

const stripTrailingCommas = (value: string) => value.replace(/,\s*([}\]])/g, '$1')

const extractLiteral = (name: string) => {
  const marker = `const ${name} =`
  const markerIndex = LEGACY_SOURCE.indexOf(marker)

  if (markerIndex < 0) {
    throw new Error(`Legacy sabiti bulunamadi: ${name}`)
  }

  let cursor = markerIndex + marker.length

  while (/\s/.test(LEGACY_SOURCE[cursor] ?? '')) {
    cursor += 1
  }

  const openChar = LEGACY_SOURCE[cursor]
  const closeChar = CLOSE_CHAR_BY_OPEN_CHAR[openChar]

  if (!closeChar) {
    throw new Error(`Legacy sabiti beklenen blok ile baslamiyor: ${name}`)
  }

  let depth = 0
  let stringDelimiter = ''
  let isEscaped = false

  for (let index = cursor; index < LEGACY_SOURCE.length; index += 1) {
    const char = LEGACY_SOURCE[index]

    if (stringDelimiter) {
      if (isEscaped) {
        isEscaped = false
        continue
      }

      if (char === '\\') {
        isEscaped = true
        continue
      }

      if (char === stringDelimiter) {
        stringDelimiter = ''
      }

      continue
    }

    if (char === '"' || char === '\'' || char === '`') {
      stringDelimiter = char
      continue
    }

    if (char === openChar) {
      depth += 1
      continue
    }

    if (char === closeChar) {
      depth -= 1

      if (depth === 0) {
        return LEGACY_SOURCE.slice(cursor, index + 1)
      }
    }
  }

  throw new Error(`Legacy sabiti tam okunamadi: ${name}`)
}

const parseJsonLikeLiteral = <T,>(name: string) => {
  const literal = extractLiteral(name)
  return JSON.parse(stripTrailingCommas(literal)) as T
}

const extractStringConstant = (name: string) => {
  const match = LEGACY_SOURCE.match(new RegExp(`const ${name} = "([^"]*)";`))

  if (!match) {
    throw new Error(`Legacy string sabiti bulunamadi: ${name}`)
  }

  return match[1]
}

export const CLASS_TOPICS = parseJsonLikeLiteral<TopicLibrary>('CLASS_TOPICS')
export const EDUCATION_LEVELS = parseJsonLikeLiteral<EducationLevelsMap>('EDUCATION_LEVELS')
export const TYT_TOPICS = parseJsonLikeLiteral<TopicMap>('TYT_TOPICS')
export const AYT_TOPICS = parseJsonLikeLiteral<TopicMap>('AYT_TOPICS')
export const AYT_EQUAL_WEIGHT_TOPICS = parseJsonLikeLiteral<TopicMap>('AYT_EQUAL_WEIGHT_TOPICS')
export const AYT_VERBAL_TOPICS = parseJsonLikeLiteral<TopicMap>('AYT_VERBAL_TOPICS')
export const KPSS_TOPICS = parseJsonLikeLiteral<Record<string, TopicMap>>('KPSS_TOPICS')

export const mergeTopicMaps = (topicMaps: TopicMap[]) => {
  const merged: TopicMap = {}

  topicMaps.forEach((topicMap) => {
    Object.entries(topicMap).forEach(([lesson, topics]) => {
      merged[lesson] ??= []

      topics.forEach((topic) => {
        if (!merged[lesson].includes(topic)) {
          merged[lesson].push(topic)
        }
      })
    })
  })

  return merged
}

export const AYT_TOPICS_BY_FIELD: Record<string, TopicMap> = {
  Sayisal: AYT_TOPICS,
  'Sayısal': AYT_TOPICS,
  'Esit Agirlik': AYT_EQUAL_WEIGHT_TOPICS,
  'Eşit Ağırlık': AYT_EQUAL_WEIGHT_TOPICS,
  Sozel: AYT_VERBAL_TOPICS,
  Sözel: AYT_VERBAL_TOPICS,
}

export const EXAM_TRACK_TOPICS: Record<string, TopicMap> = {
  TYT: TYT_TOPICS,
  AYT: AYT_TOPICS,
  'TYT + AYT': mergeTopicMaps([TYT_TOPICS, AYT_TOPICS]),
  'KPSS-B': KPSS_TOPICS['KPSS-B'] ?? {},
  'MEB-AGS': KPSS_TOPICS['MEB-AGS'] ?? {},
}

export const EDUCATION_LEVEL_OPTIONS = ['Ortaokul', 'Lise', 'Lisans']
export const STUDY_FIELD_OPTIONS = ['Sayısal', 'Eşit Ağırlık', 'Sözel']

export const SUPABASE_URL = extractStringConstant('SUPABASE_URL')
export const SUPABASE_ANON_KEY = extractStringConstant('SUPABASE_ANON_KEY')
export const MANAGED_STUDENT_DOMAIN = extractStringConstant('MANAGED_STUDENT_DOMAIN')
export const CREATE_STUDENT_FUNCTION = extractStringConstant('CREATE_STUDENT_FUNCTION')
export const LIST_MANAGED_STUDENTS_FUNCTION = extractStringConstant('LIST_MANAGED_STUDENTS_FUNCTION')
export const SAVE_STUDY_PROGRAM_FUNCTION = extractStringConstant('SAVE_STUDY_PROGRAM_FUNCTION')
export const LIST_STUDY_PROGRAMS_FUNCTION = extractStringConstant('LIST_STUDY_PROGRAMS_FUNCTION')
export const DELETE_STUDY_PROGRAM_FUNCTION = extractStringConstant('DELETE_STUDY_PROGRAM_FUNCTION')
export const LIST_STUDENT_TOPIC_PROGRESS_FUNCTION = extractStringConstant('LIST_STUDENT_TOPIC_PROGRESS_FUNCTION')
export const SAVE_STUDENT_TOPIC_PROGRESS_FUNCTION = extractStringConstant('SAVE_STUDENT_TOPIC_PROGRESS_FUNCTION')
export const DELETE_STUDENT_FUNCTION = extractStringConstant('DELETE_STUDENT_FUNCTION')

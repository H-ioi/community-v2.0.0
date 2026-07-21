/** GET /timetable 原始包体 */
export type TimetableListPayload = TimetableLesson[] | { data?: TimetableLesson[] }

/** GET /timeTable/teacher-email 多层嵌套字符串 */
export type TimetableTeacherEmailPayload =
  string | { data?: string } | { result?: { type?: string; data?: { data?: string } } }

/** GET /timeTable/save-send-record 成功标识 */
export type TimetableSendRecordPayload = 'success' | { result?: 'success' | string }

export interface TimetableLesson {
  dayOfWeek: number
  startTime: string
  endTime: string
  className: string
  room: string
  teacher: string
}

export interface TimetableQuery {
  pupil_id: string | number
  admission_no: string
  school_id: string
}

export interface TimetableWeekDay {
  weekIndex: number
  weekLabel: string
  day: string
  courseCount: number
}

export type TimetableByDay = Record<number, TimetableLesson[]>

export interface ContactTeacherCourse {
  className: string
  teacher: string
}

export interface ContactTeacherEmailQuery {
  admission_no: string
  class_name: string
  teacher_name: string
}

export interface ContactTeacherSendPayload extends ContactTeacherEmailQuery {
  content: string
  teacher_email: string
  parent_id: string | number
}

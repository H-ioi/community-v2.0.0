/** java `/grade/*` 常见 `{ result: { type, data } }` 或直接 data */
export type GradeApiPayload<T> =
  T | { data?: T } | { result?: { type?: string; data?: T } } | { type?: string; data?: T }

export interface GradeStudentInfo {
  showName?: string
  admission_no?: string
}

export interface GradeAcademicYear {
  academicId: string | number
  academicYearName: string
  academicYearStartsOn: string
  academicYearEndsOn?: string
}

export interface GradeStudentQuery {
  admission_no: string
}

export interface GradeDetailQuery {
  academic_id: string | number
  term_id?: string | number
  admission_no: string
}

export interface GradeClassScore {
  classId: string | number
  className?: string
  classShowName?: string
  classGrade?: string | number | null
}

export interface GradeRecordGroup {
  gradeType: number
  gradeTypeName?: string
  academicYearName?: string
  academicTermName?: string
  data?: GradeClassScore[]
}

export interface GradeStudentGradesPayload {
  studentGrades?: GradeRecordGroup[]
  studentInfo?: GradeStudentInfo[]
}

/** 学年总览 vs 学期明细 */
export type GradeViewType = 'Year' | 'Semester'

export interface GradingScaleItem {
  letter: string
  score: string
  descriptionKey: string
  level: number
}

/** 成绩等级说明（静态，对齐旧 consts.gradingscale） */
export const GRADING_SCALE_ITEMS: GradingScaleItem[] = [
  { letter: 'A*', score: '90-100', descriptionKey: 'grade.scaleExcellent', level: 7 },
  { letter: 'A', score: '80-89', descriptionKey: 'grade.scaleVeryGood', level: 6 },
  { letter: 'B', score: '70-79', descriptionKey: 'grade.scaleGood', level: 5 },
  { letter: 'C', score: '60-69', descriptionKey: 'grade.scalePass', level: 4 },
  { letter: 'D', score: '50-59', descriptionKey: 'grade.scaleLowPass', level: 3 },
  { letter: 'E', score: '40-49', descriptionKey: 'grade.scalePoor', level: 2 },
  { letter: 'F and Below', score: '0-39', descriptionKey: 'grade.scaleVeryPoor', level: 1 }
]

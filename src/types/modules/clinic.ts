import type { SchoolMomentItem } from '@/types/modules/school'

export interface ClinicHealthSymptom {
  en_name?: string
  cn_name?: string
}

export interface ClinicHealthInfo {
  has_allergies?: boolean
  allergies?: string
  needs_regularly_medicine?: boolean
  regularly_medicine?: string
  symptoms?: ClinicHealthSymptom[]
}

/** GET /clinic/health-info/ 原始包体（legacy 多层嵌套） */
export type ClinicHealthInfoListPayload =
  | ClinicHealthInfo[]
  | {
      data?: ClinicHealthInfo[]
      result?: { data?: ClinicHealthInfo[] }
    }

/** ISA miniapp 列表接口常见包体 */
export type ClinicApiListPayload<T> = T[] | { data?: T[] }

/** ISA miniapp 单对象接口常见包体 */
export type ClinicApiObjectPayload<T> = T | { data?: T }

/** POST /health-exam/annual/detail 原始包体（对象或数组） */
export type ClinicAnnualHealthExamPayload =
  | ClinicAnnualHealthExam[]
  | ClinicAnnualHealthExam
  | { data?: ClinicAnnualHealthExam | ClinicAnnualHealthExam[] }

/** 写操作成功时 body 通常为空 */
export type ClinicMutationResult = null

/** POST /clinic/miniapp/medical-data/status — 0 未填/未上传，1 已填/已上传 */
export interface ClinicMedicalDataStatus {
  basicInfoStatus?: number
  diseaseInfoStatus?: number
  proofStatus?: number
}

/** POST /clinic/miniapp/basic-info/detail | submit */
export interface ClinicBasicMedicalInfo {
  admissionNo?: string
  height?: string
  weight?: string
  leftVision?: string
  rightVision?: string
  leftEar?: string
  rightEar?: string
  drugAllergy?: string | null
  foodAllergy?: string | null
  contactAllergy?: string | null
  otherAllergy?: string | null
}

/** POST /clinic/miniapp/disease/detail | submit */
export interface ClinicDiseaseItem {
  diseaseId?: number
  diseaseNameOther?: string
  conditionStatus?: number | null
  needRegularMedicationSchool?: number | null
  medicationUsage?: string
  attackTimeDetail?: string
  measures?: string
  diagnosisAndTreatment?: string
  attachmentUrls?: string[]
}

export interface ClinicDiseaseSubmit {
  admissionNo: string
  diseases?: ClinicDiseaseItem[]
}

/** attachType: 1 疫苗 2 医疗特殊证明 4 入学体检 */
export interface ClinicMedicalAttachment {
  id?: string | number
  admissionNo?: string
  attachType?: number
  attachUrl?: string
  remark?: string
  createTime?: string
  updateTime?: string
}

/** POST /clinic/miniapp/health-exam/annual/detail */
export interface ClinicAnnualHealthExam {
  admissionNo?: string
  examYear?: string
  examDate?: string
  institution?: string
  /** 部分网关返回单条 url 而非 urls 数组 */
  url?: string
  urls?: string[]
}

export const CLINIC_ATTACH_TYPE = {
  VACCINE: 1,
  DOCTOR: 2,
  HEALTH_EXAM: 4
} as const

export const CLINIC_DISEASE_TYPE = 1

export interface ClinicDiseaseSetting {
  id: number
  enName?: string
  cnName?: string
}

export interface ClinicMedicationContent {
  medicineName?: string
  bringQuantity?: string
  dosage?: string
  sideEffects?: string
  routeType?: number
  routeOther?: string
  frequencyType?: number
  frequencyOther?: string
  administrationTimeType?: number
  mealTiming?: number
  startDate?: string
  endDate?: string
  leftoverDisposal?: number
}

export interface ClinicMedicationApplication {
  id?: string | number
  admissionNo?: string
  diseaseId?: number
  diseaseName?: string
  symptomDetails?: string
  applyMedication?: number
  leftoverDisposal?: number
  parentName?: string
  parentContact?: string
  parentSignaturePath?: string
  contentList?: ClinicMedicationContent[]
  diagnosisImageList?: Array<{ imagePath?: string } | string>
  status?: number
  nurseApproval?: number
  nurseOperator?: string
  remark?: string
  createTime?: string
  updateTime?: string
  createdTime?: string
}

export interface ClinicMedicationReportPayload {
  admissionNo: string
  schoolId?: string
  fullName?: string
  grade?: string
  formCode?: string
  diseaseId?: number
  symptomDetails?: string
  applyMedication: number
  remark?: string
  leftoverDisposal?: number
  contentList?: ClinicMedicationContent[]
  diagnosisImageList?: Array<{ imagePath: string }>
  parentSignaturePath?: string
  parentName?: string
  parentContact?: string
}

export interface ClinicVisitRecord {
  id?: string | number
  visitTime?: string
  chiefComplaint?: string
  diagnosisAdvice?: string
  physicalExam?: string
  parentSignaturePath?: string | null
  parentName?: string
  parentContact?: string
  parentAgree?: number
}

export interface ClinicSignVisitRecordPayload {
  id?: string | number
  admissionNo: string
  parentName: string
  parentContact: string
  parentAgree: number
  parentSignaturePath: string
}

export interface ClinicDayGroup {
  dayStr: string
  day: string
  week: string
  content: SchoolMomentItem[]
}

/** regulation/getRegulation type：1 规章制度 2 知情同意 3 授权同意 */
export const CLINIC_REGULATION_TYPE = {
  RULES: 1,
  INFORMED: 2,
  AUTHORIZATION: 3
} as const

export const CLINIC_DEFAULT_MEDICATION_AUTH_URL =
  'https://media2.isagzth.com/parent-weapp%2FAuthorization%20for%20Medication%20Administration.pdf'

export const CLINIC_NEED_MEDICATION_OPTIONS = [
  { value: 1, labelKey: 'reportOptMedicationSupervised' },
  { value: 0, labelKey: 'reportOptMedicationNone' }
] as const

export const CLINIC_LEFTOVER_DISPOSAL_OPTIONS = [
  { value: 1, labelKey: 'reportOptLeftoverFriday' },
  { value: 2, labelKey: 'reportOptLeftoverWeekend' },
  { value: 3, labelKey: 'reportOptLeftoverDiscard' }
] as const

export const CLINIC_ADMINISTRATION_TIME_OPTIONS = [
  { value: 1, labelKey: 'reportOptAdminTimeAny' },
  { value: 2, labelKey: 'reportOptAdminTimeFreq' },
  { value: 3, labelKey: 'reportOptAdminTimeStrict' }
] as const

export const CLINIC_FREQUENCY_OPTIONS = [
  { value: 1, labelKey: 'reportOptFreqOnceDaily' },
  { value: 2, labelKey: 'reportOptFreqTwiceDaily' },
  { value: 3, labelKey: 'reportOptFreqThriceDaily' },
  { value: 4, labelKey: 'reportOptFreqEvery6h' },
  { value: 5, labelKey: 'reportOptOther' }
] as const

export const CLINIC_ROUTE_OPTIONS = [
  { value: 1, labelKey: 'reportOptRouteOral' },
  { value: 2, labelKey: 'reportOptRouteTopical' },
  { value: 3, labelKey: 'reportOptRouteInhaled' },
  { value: 4, labelKey: 'reportOptRouteEyeDrops' },
  { value: 5, labelKey: 'reportOptOther' }
] as const

export const CLINIC_MEAL_TIMING_OPTIONS = [
  { value: 1, labelKey: 'reportOptMealBefore' },
  { value: 2, labelKey: 'reportOptMealAfter' }
] as const

export const CLINIC_MEDICATION_OTHER_VALUE = 5

export const CLINIC_MEDICATION_LIST_KEY = 'medicationList'
export const CLINIC_MEDICATION_DRAFT_KEY = 'medicationitem'

export interface ClinicPickerColumn {
  text: string
  value: number | string
}

export function toClinicPickerColumns(
  options: ReadonlyArray<{ value: number; labelKey: string }>,
  getLabel: (key: string) => string
): ClinicPickerColumn[] {
  return options.map((item) => ({
    text: getLabel(`clinic.${item.labelKey}`),
    value: item.value
  }))
}

export function pickClinicColumnLabel(
  value: number | string | null | undefined,
  columns: ClinicPickerColumn[]
): string {
  if (value == null || value === '') {
    return ''
  }
  const row = columns.find((column) => column.value == value)
  return row?.text ?? ''
}

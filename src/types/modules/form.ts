export type DynamicFormFieldType = 'text' | 'singleChoice' | 'multipleChoice' | 'date' | 'student'

export interface DynamicFormLocalizedText {
  ch: string
  en: string
}

export interface DynamicFormAnswerOption {
  id: string | number
  label: DynamicFormLocalizedText
  hasInput?: boolean
}

export interface DynamicFormQuestion {
  id: string
  fieldId: number
  type: DynamicFormFieldType
  question: DynamicFormLocalizedText
  label: DynamicFormLocalizedText
  labelVisible: boolean
  validates: Array<{ type: 'required' }>
  answers?: DynamicFormAnswerOption[]
  usePicker?: boolean
  dateType?: 'date' | 'datetime' | 'time'
  questionnaireId?: number
  rawFieldType?: string
  compactOrderStyle?: boolean
}

export interface DynamicFormFieldValue {
  id: string
  value:
    | string
    | number
    | string[]
    | { choice: Array<string | number>; input: Array<{ id: string | number; value: string }> }
}

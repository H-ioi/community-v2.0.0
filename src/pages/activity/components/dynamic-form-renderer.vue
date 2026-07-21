<template>
  <view v-if="formQuestions.length > 0" class="dynamic-form-renderer">
    <form-field-item
      v-for="question in formQuestions"
      :key="question.id"
      :ref="(el) => setFieldRef(question.id, el)"
      :question="question" />
  </view>
</template>

<script setup lang="ts">
import FormFieldItem from './form-field-item.vue'
import type {
  ActivityHistoryStudent,
  ActivityQuestionnaireCollectionDTO,
  ActivityQuestionnaireRaw,
  DynamicFormFieldRaw
} from '@/types/modules/activity'
import type { DynamicFormFieldValue, DynamicFormQuestion } from '@/types/modules/form'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

function tryParseJson(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'string') {
    return null
  }
  const text = raw.trim()
  if (!text || (text[0] !== '{' && text[0] !== '[')) {
    return null
  }
  try {
    const parsed = JSON.parse(text) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function pickFirstDefined(candidates: unknown[]): unknown {
  for (const value of candidates) {
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return ''
}

function normalizeOptionIdValue(rawValue: unknown): string | number {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return ''
  }
  const asNumber = Number(rawValue)
  if (!Number.isNaN(asNumber) && String(asNumber) === String(rawValue).trim()) {
    return asNumber
  }
  return String(rawValue)
}

function resolveOptionAnswerId(
  item: Record<string, unknown> | null,
  index: number
): string | number {
  if (!item) {
    return String(index + 1)
  }
  const parsedValue = tryParseJson(item.value)
  const parsedLabel = tryParseJson(item.label)
  const parsed =
    parsedValue || (parsedLabel && typeof parsedLabel === 'object' ? parsedLabel : null)
  const id = pickFirstDefined([
    item.id,
    item.optionId,
    item.option_id,
    item.valueId,
    item.value_id,
    parsed?.id,
    parsed?.optionId,
    parsed?.option_id,
    parsed?.valueId,
    parsed?.value_id
  ])
  const fallbackId = String(index + 1)
  return normalizeOptionIdValue(id === '' ? fallbackId : id)
}

function resolveOptionDisplayText(item: Record<string, unknown> | null, index: number): string {
  const parsedValue = item && tryParseJson(item.value)
  const parsedLabel = item && tryParseJson(item.label)
  const parsed =
    parsedValue || (parsedLabel && typeof parsedLabel === 'object' ? parsedLabel : null)
  const text = pickFirstDefined([
    parsed?.label,
    parsed?.name,
    parsed?.text,
    item?.label,
    item?.value
  ])
  if (text !== '') {
    return String(text)
  }
  return String(resolveOptionAnswerId(item, index))
}

function buildPropertyMap(
  field: DynamicFormFieldRaw
): Record<string, Array<Record<string, unknown>>> {
  const propertyMap: Record<string, Array<Record<string, unknown>>> = {}
  ;(field.properties || []).forEach((item) => {
    const key = String(item.key || '')
    if (!key) {
      return
    }
    if (!propertyMap[key]) {
      propertyMap[key] = []
    }
    propertyMap[key].push(item as Record<string, unknown>)
  })
  return propertyMap
}

function getPropertyValue(
  propertyMap: Record<string, Array<Record<string, unknown>>>,
  key: string,
  defaultValue = ''
): string {
  const list = propertyMap[key] || []
  if (list.length === 0) {
    return defaultValue
  }
  const value = list[0].value
  return value === undefined || value === null ? defaultValue : String(value)
}

function mapFieldType(type?: string): DynamicFormQuestion['type'] {
  switch (type) {
    case 'input':
      return 'text'
    case 'radio':
    case 'select':
      return 'singleChoice'
    case 'checkbox':
      return 'multipleChoice'
    case 'datetimepicker':
      return 'date'
    default:
      return 'text'
  }
}

function transformDynamicFormField(
  field: DynamicFormFieldRaw,
  placeholders: { enter: string; select: string }
): DynamicFormQuestion {
  const propertyMap = buildPropertyMap(field)
  const options = propertyMap.option || []
  const placeholder =
    getPropertyValue(
      propertyMap,
      'placeholder',
      field.type === 'input' ? placeholders.enter : placeholders.select
    ) || ''
  const question: DynamicFormQuestion = {
    id: String(field.id),
    fieldId: Number(field.id),
    compactOrderStyle: true,
    labelVisible: field.labelVisible !== false,
    question: {
      ch: field.label || '',
      en: field.label || ''
    },
    label: {
      ch: placeholder,
      en: placeholder
    },
    validates: field.required ? [{ type: 'required' }] : [],
    type: mapFieldType(field.type),
    rawFieldType: field.type
  }

  if (field.type === 'radio' || field.type === 'checkbox' || field.type === 'select') {
    question.answers = options.map((item, index) => {
      const answerId = resolveOptionAnswerId(item, index)
      const displayText = resolveOptionDisplayText(item, index)
      return {
        id: answerId,
        label: {
          ch: displayText,
          en: displayText
        }
      }
    })
  }

  if (field.type === 'select') {
    question.usePicker = true
  }

  if (field.type === 'datetimepicker') {
    const dateType = getPropertyValue(propertyMap, 'datetime_type', 'date')
    question.dateType = dateType === 'datetime' || dateType === 'time' ? dateType : 'date'
  }

  return question
}

function buildStudentSelectQuestion(
  studentList: Array<{ id: string | number; label: string }>,
  questionnaireId: number,
  labels: { titleCh: string; titleEn: string; placeholderCh: string; placeholderEn: string }
): DynamicFormQuestion {
  return {
    id: 'student',
    fieldId: 0,
    type: 'student',
    compactOrderStyle: true,
    labelVisible: true,
    question: {
      ch: labels.titleCh,
      en: labels.titleEn
    },
    label: {
      ch: labels.placeholderCh,
      en: labels.placeholderEn
    },
    validates: [{ type: 'required' }],
    answers: studentList.map((item) => ({
      id: item.id,
      label: {
        ch: item.label,
        en: item.label
      }
    })),
    questionnaireId
  }
}

function shouldNeedStudentInfo(questions: ActivityQuestionnaireRaw | null): boolean {
  const needStudentInfo = questions?.activityQuestionnaireDTO?.needStudentInfo
  return needStudentInfo === true || Number(needStudentInfo) === 1 || needStudentInfo === '1'
}

function serializeFieldValue(value: DynamicFormFieldValue['value'], rawType = ''): string {
  const normalizedType = String(rawType || '').toLowerCase()
  const needArrayStringValue =
    normalizedType === 'checkbox' ||
    normalizedType === 'select' ||
    normalizedType === 'datetimepicker'

  if (needArrayStringValue && (value == null || value === '')) {
    return '[]'
  }
  if (value == null) {
    return ''
  }
  if (needArrayStringValue) {
    let arr: Array<string | number> = []
    if (Array.isArray(value)) {
      arr = [...value]
    } else if (typeof value === 'object' && Array.isArray(value.choice)) {
      arr = [...value.choice]
      if (Array.isArray(value.input) && value.input.length > 0) {
        value.input.forEach((item) => {
          if (item?.value) {
            arr.push(item.value)
          }
        })
      }
    } else {
      arr = [value as string | number]
    }
    return JSON.stringify(arr.map((item) => String(normalizeOptionIdValue(item))))
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(normalizeOptionIdValue(value))
  }
  if (Array.isArray(value)) {
    return JSON.stringify(value.map((item) => String(normalizeOptionIdValue(item))))
  }
  if (typeof value === 'object') {
    if (Array.isArray(value.choice)) {
      return JSON.stringify(value.choice.map((item) => String(normalizeOptionIdValue(item))))
    }
    return JSON.stringify(value)
  }
  return String(normalizeOptionIdValue(value))
}

function buildQuestionnaireCollectionDTO(
  questions: ActivityQuestionnaireRaw,
  formQuestions: DynamicFormQuestion[],
  values: DynamicFormFieldValue[]
): ActivityQuestionnaireCollectionDTO {
  const studentValue = values.find((item) => item.id === 'student')
  const studentSurveyId = Number((studentValue && studentValue.value) || 0)
  const dynamicFieldValues = values.filter((item) => item.id !== 'student')
  const questionnaireId = Number(questions.activityQuestionnaireDTO?.id || 0)
  const templateFormId = Number(questions.templateDynamicFormCollectionDTO?.id || 0)

  const questionMap: Record<string, DynamicFormQuestion> = {}
  formQuestions.forEach((question) => {
    questionMap[String(question.id)] = question
  })

  return {
    questionnaireId,
    studentSurveyId,
    dynamicFormAddDTO: {
      templateFormId,
      fields: dynamicFieldValues.map((item) => ({
        id: 0,
        isHide: 0,
        templateFormFieldId: Number(item.id),
        value: serializeFieldValue(item.value, questionMap[String(item.id)]?.rawFieldType || '')
      }))
    }
  }
}

type FormFieldItemExpose = {
  validateValue: () => boolean
  getValue: () => DynamicFormFieldValue | null
  setValue: (value: DynamicFormFieldValue['value']) => void
}

const props = defineProps<{
  questions: ActivityQuestionnaireRaw | null
  parentId?: string | number
  students?: ActivityHistoryStudent[]
}>()

const { t } = useI18n()
const fieldRefs = ref<Record<string, FormFieldItemExpose | null>>({})

const formQuestions = computed(() => buildFormQuestions(props.questions, props.students))

const hasQuestions = computed(() => formQuestions.value.length > 0)

function setFieldRef(questionId: string, el: unknown) {
  fieldRefs.value[questionId] = (el as FormFieldItemExpose | null) || null
}

function buildFormQuestions(
  rawQuestions: ActivityQuestionnaireRaw | null,
  students?: ActivityHistoryStudent[]
): DynamicFormQuestion[] {
  if (!rawQuestions) {
    return []
  }
  const fields = rawQuestions.templateDynamicFormCollectionDTO?.fields || []
  const dynamicQuestions = fields
    .filter((item) => Number(item.isHide || 0) !== 1)
    .sort((a, b) => Number(a.sort || 0) - Number(b.sort || 0))
    .map((field) =>
      transformDynamicFormField(field, {
        enter: t('form.pleaseEnter'),
        select: t('form.pleaseSelect')
      })
    )

  if (!shouldNeedStudentInfo(rawQuestions)) {
    return dynamicQuestions
  }

  // 问卷要求关联学生时，在动态字段前插入必选「学生」题（fieldId=0）
  const questionnaireId = Number(rawQuestions.activityQuestionnaireDTO?.id || 0)
  const studentList = (students || []).map((item) => ({
    id: item.id || 0,
    label: item.name || item.studentName || item.student_name || item.cnName || item.cn_name || ''
  }))
  const studentQuestion = buildStudentSelectQuestion(studentList, questionnaireId, {
    titleCh: t('form.selectStudent'),
    titleEn: t('form.selectStudent'),
    placeholderCh: t('form.pleaseSelect'),
    placeholderEn: t('form.pleaseSelect')
  })
  return [studentQuestion, ...dynamicQuestions]
}

watch(formQuestions, () => {
  fieldRefs.value = {}
})

function validate(): boolean {
  let passed = true
  formQuestions.value.forEach((question) => {
    const field = fieldRefs.value[question.id]
    if (field && !field.validateValue()) {
      passed = false
    }
  })
  return passed
}

function collectValues(): DynamicFormFieldValue[] {
  const values: DynamicFormFieldValue[] = []
  formQuestions.value.forEach((question) => {
    const field = fieldRefs.value[question.id]
    if (!field) {
      return
    }
    const value = field.getValue()
    if (value) {
      values.push(value)
    }
  })
  return values
}

function getValueForBackend(): ActivityQuestionnaireCollectionDTO | null {
  if (!props.questions || formQuestions.value.length === 0) {
    return null
  }
  return buildQuestionnaireCollectionDTO(props.questions, formQuestions.value, collectValues())
}

defineExpose({
  hasQuestions,
  validate,
  getValueForBackend
})
</script>

<style scoped lang="scss">
.dynamic-form-renderer {
  background: #fff;
}
</style>

<template>
  <view class="form-field-item">
    <view
      v-if="question.type === 'text' && question.compactOrderStyle"
      class="form-field-item__order-input">
      <text
        class="form-field-item__order-input-label"
        :class="{ 'form-field-item__order-input-label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <input
        v-model="textValue"
        class="form-field-item__order-input-control"
        type="text"
        :placeholder="displayPlaceholder"
        placeholder-style="color:#B8BDC7;font-size:28rpx;"
        @blur="touch" />
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view v-else-if="question.type === 'text'" class="form-field-item__stacked">
      <text
        class="form-field-item__label"
        :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <input
        v-model="textValue"
        class="form-field-item__input"
        type="text"
        :placeholder="displayPlaceholder"
        placeholder-style="color:#B8BDC7;font-size:28rpx;"
        @blur="touch" />
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view
      v-else-if="question.type === 'student' && question.compactOrderStyle"
      class="form-field-item__order-nav"
      @tap="openStudentSelection">
      <text
        class="form-field-item__order-nav-label"
        :class="{ 'form-field-item__order-nav-label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <view class="form-field-item__order-nav-control">
        <text
          class="form-field-item__order-nav-value"
          :class="{ 'form-field-item__order-nav-value--placeholder': !studentDisplayText }">
          {{ studentDisplayText || displayPlaceholder }}
        </text>
        <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" />
      </view>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view v-else-if="question.type === 'student'" class="form-field-item__student">
      <view
        class="form-field-item__student-row"
        :class="{ 'form-field-item__student-row--error': Boolean(errorMessage) }"
        @tap="openStudentSelection">
        <text
          class="form-field-item__label"
          :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
          {{ displayQuestion }}
        </text>
        <view class="form-field-item__student-control">
          <text
            class="form-field-item__student-value"
            :class="{ 'form-field-item__student-value--placeholder': !studentDisplayText }">
            {{ studentDisplayText || displayPlaceholder }}
          </text>
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" class="form-field-item__arrow" />
        </view>
      </view>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view
      v-else-if="question.type === 'singleChoice' && usePicker"
      class="form-field-item__stacked">
      <text
        class="form-field-item__label"
        :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <picker
        mode="selector"
        :range="pickerLabels"
        :value="pickerIndex"
        @change="handlePickerChange">
        <view class="form-field-item__picker">
          <text
            class="form-field-item__picker-value"
            :class="{ 'form-field-item__picker-value--placeholder': !pickerDisplay }">
            {{ pickerDisplay || displayPlaceholder }}
          </text>
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" class="form-field-item__arrow" />
        </view>
      </picker>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view v-else-if="question.type === 'singleChoice'" class="form-field-item__choice-block">
      <text
        class="form-field-item__label"
        :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <view
        v-for="answer in question.answers || []"
        :key="String(answer.id)"
        class="form-field-item__choice-row"
        @tap="selectSingle(answer.id)">
        <view
          class="form-field-item__radio"
          :class="{ 'form-field-item__radio--checked': isSingleSelected(answer.id) }">
          <view class="form-field-item__radio-dot" />
        </view>
        <text class="form-field-item__choice-label">{{ displayAnswer(answer) }}</text>
      </view>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view v-else-if="question.type === 'multipleChoice'" class="form-field-item__choice-block">
      <text
        class="form-field-item__label"
        :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <view
        v-for="answer in question.answers || []"
        :key="String(answer.id)"
        class="form-field-item__choice-row"
        @tap="toggleMultiple(answer.id)">
        <view
          class="form-field-item__checkbox"
          :class="{ 'form-field-item__checkbox--checked': isMultipleSelected(answer.id) }">
          <text class="form-field-item__checkmark">✓</text>
        </view>
        <text class="form-field-item__choice-label">{{ displayAnswer(answer) }}</text>
      </view>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>

    <view v-else-if="question.type === 'date'" class="form-field-item__stacked">
      <text
        class="form-field-item__label"
        :class="{ 'form-field-item__label--error': Boolean(errorMessage) }">
        {{ displayQuestion }}
      </text>
      <picker mode="date" :value="dateValue || today" @change="handleDateChange">
        <view class="form-field-item__picker">
          <text
            class="form-field-item__picker-value"
            :class="{ 'form-field-item__picker-value--placeholder': !dateValue }">
            {{ dateValue || displayPlaceholder }}
          </text>
          <app-icon icon="right-copy" color="#B8BDC7" size="32rpx" class="form-field-item__arrow" />
        </view>
      </picker>
      <text v-if="errorMessage" class="form-field-item__error">{{ errorMessage }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import type {
  DynamicFormAnswerOption,
  DynamicFormFieldValue,
  DynamicFormQuestion
} from '@/types/modules/form'
import AppIcon from '@/components/common/app-icon.vue'
import { authNavigate } from '@/composables/auth-router'
import { useActivityStudentSelect } from '@/composables/use-activity-student-select'
import { pickLocalized } from '@/utils/modules/locale-text'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  question: DynamicFormQuestion
}>()

const { t, locale } = useI18n()
const { takeSelection } = useActivityStudentSelect()

const textValue = ref('')
const singleValue = ref<string | number | null>(null)
const studentDisplayName = ref('')
const multipleValue = ref<Array<string | number>>([])
const dateValue = ref('')
const errorMessage = ref('')
const touched = ref(false)

const today = new Date().toISOString().slice(0, 10)

const usePicker = computed(
  () => Boolean(props.question.usePicker) || (props.question.answers?.length || 0) > 5
)

const displayQuestion = computed(() =>
  pickLocalized(locale.value, props.question.question.ch, props.question.question.en)
)
const displayPlaceholder = computed(() =>
  pickLocalized(locale.value, props.question.label.ch, props.question.label.en)
)

const pickerLabels = computed(() =>
  (props.question.answers || []).map((item) => displayAnswer(item))
)

const pickerIndex = computed(() => {
  const answers = props.question.answers || []
  const index = answers.findIndex((item) => String(item.id) === String(singleValue.value))
  return index >= 0 ? index : 0
})

const pickerDisplay = computed(() => {
  const answers = props.question.answers || []
  const match = answers.find((item) => String(item.id) === String(singleValue.value))
  return match ? displayAnswer(match) : ''
})

const studentDisplayText = computed(() => {
  if (props.question.type !== 'student') {
    return ''
  }
  if (studentDisplayName.value) {
    return studentDisplayName.value
  }
  return pickerDisplay.value
})

function applySelectedStudent() {
  if (props.question.type !== 'student') {
    return
  }
  const selectedStudent = takeSelection(props.question.questionnaireId ?? 0)
  if (!selectedStudent?.id) {
    return
  }
  singleValue.value = selectedStudent.id
  studentDisplayName.value =
    selectedStudent.name ||
    selectedStudent.studentName ||
    selectedStudent.student_name ||
    selectedStudent.cnName ||
    selectedStudent.cn_name ||
    ''
  touch()
  validateValue()
}

function openStudentSelection() {
  authNavigate({
    url: '/pages/activity/student-management-list',
    requireAuth: true,
    query: {
      questionnaireId: props.question.questionnaireId || 0,
      selectedStudentId: singleValue.value || 0
    }
  })
}

function displayAnswer(answer: DynamicFormAnswerOption): string {
  return pickLocalized(locale.value, answer.label.ch, answer.label.en)
}

function isRequired(): boolean {
  return props.question.validates.some((item) => item.type === 'required')
}

function touch() {
  touched.value = true
}

function validateValue(): boolean {
  errorMessage.value = ''
  if (!isRequired()) {
    return true
  }
  if (props.question.type === 'text' && !textValue.value.trim()) {
    errorMessage.value = t('form.fieldRequired')
    return false
  }
  if (props.question.type === 'date' && !dateValue.value) {
    errorMessage.value = t('form.fieldRequired')
    return false
  }
  if (
    (props.question.type === 'singleChoice' || props.question.type === 'student') &&
    (singleValue.value === null || singleValue.value === '')
  ) {
    errorMessage.value = t('form.fieldRequired')
    return false
  }
  if (props.question.type === 'multipleChoice' && multipleValue.value.length === 0) {
    errorMessage.value = t('form.fieldRequired')
    return false
  }
  return true
}

function getValue(): DynamicFormFieldValue | null {
  if (props.question.type === 'text') {
    return { id: props.question.id, value: textValue.value.trim() }
  }
  if (props.question.type === 'date') {
    return { id: props.question.id, value: dateValue.value }
  }
  if (props.question.type === 'singleChoice' || props.question.type === 'student') {
    if (singleValue.value === null || singleValue.value === '') {
      return null
    }
    return { id: props.question.id, value: singleValue.value }
  }
  if (props.question.type === 'multipleChoice') {
    return {
      id: props.question.id,
      value: {
        choice: [...multipleValue.value],
        input: []
      }
    }
  }
  return null
}

function setValue(value: DynamicFormFieldValue['value']) {
  if (props.question.type === 'text') {
    textValue.value = typeof value === 'string' ? value : ''
    return
  }
  if (props.question.type === 'date') {
    dateValue.value = typeof value === 'string' ? value : ''
    return
  }
  if (props.question.type === 'singleChoice' || props.question.type === 'student') {
    singleValue.value = value as string | number
    if (props.question.type === 'student') {
      studentDisplayName.value = ''
      const answers = props.question.answers || []
      const match = answers.find((item) => String(item.id) === String(value))
      if (match) {
        studentDisplayName.value = displayAnswer(match)
      }
    }
    return
  }
  if (
    props.question.type === 'multipleChoice' &&
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    multipleValue.value = Array.isArray(value.choice) ? [...value.choice] : []
  }
}

function selectSingle(id: string | number) {
  singleValue.value = id
  touch()
  validateValue()
}

function isSingleSelected(id: string | number): boolean {
  return String(singleValue.value) === String(id)
}

function toggleMultiple(id: string | number) {
  const index = multipleValue.value.findIndex((item) => String(item) === String(id))
  if (index >= 0) {
    multipleValue.value.splice(index, 1)
  } else {
    multipleValue.value.push(id)
  }
  touch()
  validateValue()
}

function isMultipleSelected(id: string | number): boolean {
  return multipleValue.value.some((item) => String(item) === String(id))
}

function handlePickerChange(event: { detail: { value: string | number } }) {
  const index = Number(event.detail.value)
  const answers = props.question.answers || []
  singleValue.value = answers[index]?.id ?? null
  touch()
  validateValue()
}

function handleDateChange(event: { detail: { value: string } }) {
  dateValue.value = event.detail.value
  touch()
  validateValue()
}

onShow(() => {
  applySelectedStudent()
})

defineExpose({
  validateValue,
  getValue,
  setValue
})
</script>

<style scoped lang="scss">
.form-field-item {
  border-top: 1rpx solid #f0f0f0;

  &__order-input {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    padding: 22rpx 0;
  }

  &__order-input-label {
    width: 100%;
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #222;

    &--error {
      color: #e34d59;
    }
  }

  &__order-input-control {
    width: 100%;
    font-size: 28rpx;
    color: #666;
    text-align: left;
  }

  &__order-nav {
    padding: 22rpx 0;
  }

  &__order-nav-label {
    display: block;
    margin-bottom: 12rpx;
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #222;

    &--error {
      color: #e34d59;
    }
  }

  &__order-nav-control {
    display: flex;
    gap: 8rpx;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  &__order-nav-value {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    color: #666;
    text-align: left;

    &--placeholder {
      color: #b8bdc7;
    }
  }

  &__stacked,
  &__choice-block,
  &__student {
    padding: 22rpx 0;
  }

  &__student-row {
    display: flex;
    flex-direction: column;
    gap: 12rpx;

    &--error {
      .form-field-item__student-value {
        color: #e34d59;
      }
    }
  }

  &__student-control {
    display: flex;
    gap: 8rpx;
    align-items: center;
    justify-content: space-between;
  }

  &__student-value {
    flex: 1;
    min-width: 0;
    font-size: 28rpx;
    color: #666;

    &--placeholder {
      color: #b8bdc7;
    }
  }

  &__label {
    display: block;
    margin-bottom: 12rpx;
    font-size: 28rpx;
    font-weight: 500;
    line-height: 40rpx;
    color: #222;

    &--error {
      color: #e34d59;
    }
  }

  &__input {
    width: 100%;
    font-size: 28rpx;
    color: #666;
  }

  &__picker {
    display: flex;
    gap: 8rpx;
    align-items: center;
    justify-content: space-between;
  }

  &__picker-value {
    flex: 1;
    font-size: 28rpx;
    color: #666;

    &--placeholder {
      color: #b8bdc7;
    }
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
  }

  &__choice-row {
    display: flex;
    gap: 16rpx;
    align-items: flex-start;
    padding: 10rpx 0;
  }

  &__choice-label {
    flex: 1;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #222;
  }

  &__radio,
  &__checkbox {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 36rpx;
    height: 36rpx;
    margin-top: 2rpx;
    border: 2rpx solid #c8c9cc;
  }

  &__radio {
    border-radius: 50%;

    &--checked {
      background: #e9f4ff;
      border-color: #2a3f54;
    }
  }

  &__radio-dot {
    width: 16rpx;
    height: 16rpx;
    background: transparent;
    border-radius: 50%;

    .form-field-item__radio--checked & {
      background: #2a3f54;
    }
  }

  &__checkbox {
    border-radius: 8rpx;

    &--checked {
      background: #e9f4ff;
      border-color: #2a3f54;
    }
  }

  &__checkmark {
    font-size: 24rpx;
    line-height: 1;
    color: transparent;

    .form-field-item__checkbox--checked & {
      color: #2a3f54;
    }
  }

  &__error {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    line-height: 32rpx;
    color: #e34d59;
  }
}
</style>

<template>
  <view class="add-student-form-list">
    <add-student-form-card
      v-for="(student, index) in students"
      :key="student.id"
      v-model="students[index]"
      :index="index"
      :querying-id="queryingId"
      :student-type-labels="studentTypeLabels"
      :gender-labels="genderLabels"
      :yes-no-labels="yesNoLabels"
      :today-date="todayDate"
      @remove="emit('remove', $event)"
      @student-type-change="(id, event) => emit('student-type-change', id, event)"
      @not-isa-gender-change="(id, event) => emit('not-isa-gender-change', id, event)"
      @adult-gender-change="(id, event) => emit('adult-gender-change', id, event)"
      @birth-change="(id, event) => emit('birth-change', id, event)"
      @isa-parent-change="(id, event) => emit('isa-parent-change', id, event)"
      @query-student="emit('query-student', $event)" />

    <view class="add-student-form-list__add-row motion-pressable" @tap="emit('add')">
      <text class="add-student-form-list__add-icon">+</text>
      <text class="add-student-form-list__add-text">{{ t('auth.addStudents') }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import AddStudentFormCard from './add-student-form-card.vue'
import type {
  AddStudentForm,
  DatePickerChangeEvent,
  PickerChangeEvent
} from './add-student-form-shared'
import { useI18n } from 'vue-i18n'

const students = defineModel<AddStudentForm[]>({ required: true })

defineProps<{
  queryingId: number
  studentTypeLabels: string[]
  genderLabels: string[]
  yesNoLabels: string[]
  todayDate: string
}>()

const emit = defineEmits<{
  remove: [id: number]
  add: []
  'student-type-change': [id: number, event: PickerChangeEvent]
  'not-isa-gender-change': [id: number, event: PickerChangeEvent]
  'adult-gender-change': [id: number, event: PickerChangeEvent]
  'birth-change': [id: number, event: DatePickerChangeEvent]
  'isa-parent-change': [id: number, event: PickerChangeEvent]
  'query-student': [student: AddStudentForm]
}>()

const { t } = useI18n()
</script>

<style scoped lang="scss">
.add-student-form-list {
  &__add-row {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24rpx 0 8rpx;
  }

  &__add-icon {
    font-size: 40rpx;
    font-weight: 600;
    line-height: 1;
    color: #2a3f54;
  }

  &__add-text {
    margin-left: 12rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #2a3f54;
  }
}
</style>

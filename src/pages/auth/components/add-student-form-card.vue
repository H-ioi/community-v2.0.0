<template>
  <view class="add-student-form-card">
    <view v-if="index > 0" class="add-student-form-card__remove-row">
      <view
        class="add-student-form-card__remove motion-pressable"
        @tap="emit('remove', student.id)">
        <text class="add-student-form-card__remove-icon">×</text>
      </view>
    </view>

    <view class="add-student-form-card__row">
      <picker
        mode="selector"
        :range="studentTypeLabels"
        :value="student.studentType - 1"
        @change="emit('student-type-change', student.id, $event)">
        <view class="add-student-form-card__input-row">
          <text
            class="add-student-form-card__input"
            :class="{
              'add-student-form-card__input--placeholder':
                !studentTypeLabels[student.studentType - 1]
            }">
            {{ studentTypeLabels[student.studentType - 1] || t('auth.studentTypePlaceholder') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="add-student-form-card__arrow" />
        </view>
      </picker>
    </view>

    <template v-if="student.studentType === StudentType.isa">
      <view class="add-student-form-card__row">
        <view class="add-student-form-card__input-row add-student-form-card__input-row--code">
          <input
            v-model="student.isa.admissionNo"
            class="add-student-form-card__input"
            type="text"
            :placeholder="t('auth.admissionNoPlaceholder')"
            placeholder-class="add-student-form-card__placeholder"
            @input="student.isa.info = null" />
          <view
            v-if="student.isa.admissionNo.trim().length > 3"
            class="add-student-form-card__query-btn motion-pressable"
            :class="{ 'add-student-form-card__query-btn--disabled': queryingId === student.id }"
            @tap="emit('query-student', student)">
            {{ t('auth.queryStudent') }}
          </view>
        </view>
      </view>

      <template v-if="student.isa.info">
        <view class="add-student-form-card__row">
          <view class="add-student-form-card__input-row add-student-form-card__input-row--readonly">
            <text class="add-student-form-card__readonly">
              {{ student.isa.info.en_name || '' }}
            </text>
          </view>
        </view>
        <view class="add-student-form-card__row">
          <view class="add-student-form-card__input-row add-student-form-card__input-row--readonly">
            <text class="add-student-form-card__readonly">
              {{ student.isa.info.birthdate || '' }}
            </text>
          </view>
        </view>
        <view class="add-student-form-card__row">
          <view class="add-student-form-card__input-row add-student-form-card__input-row--readonly">
            <text class="add-student-form-card__readonly">
              {{ student.isa.info.school?.en_name || t('auth.notAvailable') }}
            </text>
          </view>
        </view>
        <view class="add-student-form-card__row">
          <view class="add-student-form-card__input-row add-student-form-card__input-row--readonly">
            <text class="add-student-form-card__readonly">
              {{ student.isa.info.year_group?.label || t('auth.notAvailable') }}
            </text>
          </view>
        </view>
      </template>
    </template>

    <template v-else-if="student.studentType === StudentType.notIsa">
      <view class="add-student-form-card__row">
        <view class="add-student-form-card__input-row">
          <input
            v-model="student.notIsa.name"
            class="add-student-form-card__input"
            type="text"
            :placeholder="t('auth.studentNamePlaceholder')"
            placeholder-class="add-student-form-card__placeholder" />
        </view>
      </view>
      <view class="add-student-form-card__row">
        <picker
          mode="selector"
          :range="genderLabels"
          :value="student.notIsa.gender > 0 ? student.notIsa.gender - 1 : 0"
          @change="emit('not-isa-gender-change', student.id, $event)">
          <view class="add-student-form-card__input-row">
            <text
              class="add-student-form-card__input"
              :class="{ 'add-student-form-card__input--placeholder': student.notIsa.gender <= 0 }">
              {{
                student.notIsa.gender > 0
                  ? genderLabels[student.notIsa.gender - 1]
                  : t('auth.genderPlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="add-student-form-card__arrow" />
          </view>
        </picker>
      </view>
      <view class="add-student-form-card__row">
        <picker
          mode="date"
          :value="student.notIsa.birth || '2000-01-01'"
          start="2000-01-01"
          :end="todayDate"
          @change="emit('birth-change', student.id, $event)">
          <view class="add-student-form-card__input-row">
            <text
              class="add-student-form-card__input"
              :class="{ 'add-student-form-card__input--placeholder': !student.notIsa.birth }">
              {{ student.notIsa.birth || t('auth.birthdatePlaceholder') }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="add-student-form-card__arrow" />
          </view>
        </picker>
      </view>
      <view class="add-student-form-card__row">
        <view class="add-student-form-card__input-row">
          <input
            v-model="student.notIsa.school"
            class="add-student-form-card__input"
            type="text"
            :placeholder="t('auth.schoolPlaceholder')"
            placeholder-class="add-student-form-card__placeholder" />
        </view>
      </view>
    </template>

    <template v-else>
      <view class="add-student-form-card__row">
        <view class="add-student-form-card__input-row">
          <input
            v-model="student.adult.name"
            class="add-student-form-card__input"
            type="text"
            :placeholder="t('auth.studentNamePlaceholder')"
            placeholder-class="add-student-form-card__placeholder" />
        </view>
      </view>
      <view class="add-student-form-card__row">
        <picker
          mode="selector"
          :range="genderLabels"
          :value="student.adult.gender > 0 ? student.adult.gender - 1 : 0"
          @change="emit('adult-gender-change', student.id, $event)">
          <view class="add-student-form-card__input-row">
            <text
              class="add-student-form-card__input"
              :class="{ 'add-student-form-card__input--placeholder': student.adult.gender <= 0 }">
              {{
                student.adult.gender > 0
                  ? genderLabels[student.adult.gender - 1]
                  : t('auth.genderPlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="add-student-form-card__arrow" />
          </view>
        </picker>
      </view>
      <view class="add-student-form-card__row">
        <picker
          mode="selector"
          :range="yesNoLabels"
          :value="student.adult.isIsaParent > 0 ? student.adult.isIsaParent - 1 : 0"
          @change="emit('isa-parent-change', student.id, $event)">
          <view class="add-student-form-card__input-row">
            <text
              class="add-student-form-card__input"
              :class="{
                'add-student-form-card__input--placeholder': student.adult.isIsaParent <= 0
              }">
              {{
                student.adult.isIsaParent > 0
                  ? yesNoLabels[student.adult.isIsaParent - 1]
                  : t('auth.isIsaParentPlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="add-student-form-card__arrow" />
          </view>
        </picker>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import {
  StudentType,
  type AddStudentForm,
  type DatePickerChangeEvent,
  type PickerChangeEvent
} from './add-student-form-shared'
import { useI18n } from 'vue-i18n'

const student = defineModel<AddStudentForm>({ required: true })

defineProps<{
  index: number
  queryingId: number
  studentTypeLabels: string[]
  genderLabels: string[]
  yesNoLabels: string[]
  todayDate: string
}>()

const emit = defineEmits<{
  remove: [id: number]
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
.add-student-form-card {
  margin-bottom: 30rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: #fff;

  &__remove-row {
    display: flex;
    justify-content: flex-end;
    padding: 16rpx 24rpx 0;
  }

  &__remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
  }

  &__remove-icon {
    font-size: 40rpx;
    line-height: 1;
    color: #2a3f54;
  }

  &__row {
    border-bottom: 2rpx solid #f5f5f5;

    &:last-child {
      border-bottom: none;
    }
  }

  &__input-row {
    display: flex;
    align-items: center;
    min-height: 96rpx;
    padding: 0 32rpx;

    &--code {
      padding-right: 24rpx;
    }

    &--readonly {
      min-height: 80rpx;
    }
  }

  &__input {
    flex: 1;
    min-width: 0;
    height: 96rpx;
    font-size: 28rpx;
    line-height: 96rpx;
    color: #333;

    &--placeholder {
      color: #8c9091;
    }
  }

  &__readonly {
    font-size: 28rpx;
    line-height: 40rpx;
    color: #666;
  }

  &__placeholder {
    font-size: 28rpx;
    color: #8c9091;
  }

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 16rpx;
  }

  &__query-btn {
    flex-shrink: 0;
    margin-left: 16rpx;
    font-size: 24rpx;
    font-weight: 600;
    color: #2a3f54;
    white-space: nowrap;

    &--disabled {
      color: #c0c0c0;
    }
  }
}
</style>

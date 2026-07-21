<template>
  <view class="profile-page">
    <auth-gate>
      <page-nav-bar title-key="nav.profileTitle" variant="surface" />

      <page-skeleton v-if="profileContext.loading" />

      <error-state
        v-else-if="profileContext.error"
        :title="t('profile.loadError')"
        :description="profileContext.error"
        @retry="profileContext.loadPersonalInfo" />

      <view v-else class="profile-page__body" :class="profileContext.pageEnterClass">
        <scroll-view class="profile-page__scroll" scroll-y :show-scrollbar="false">
          <profile-parent-section />
          <profile-student-section />
          <profile-gathering-section />
        </scroll-view>

        <view class="profile-page__footer">
          <button
            class="profile-page__submit motion-pressable"
            :loading="profileContext.submitting"
            :disabled="profileContext.submitting"
            @tap="profileContext.handleSubmit">
            {{ profileContext.isCreate ? t('profile.submit') : t('profile.edit') }}
          </button>
        </view>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { userApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import ProfileGatheringSection from '@/pages/mine-sub/components/profile-gathering-section.vue'
import ProfileParentSection from '@/pages/mine-sub/components/profile-parent-section.vue'
import ProfileStudentSection from '@/pages/mine-sub/components/profile-student-section.vue'
import type {
  PersonalInfoPayload,
  PersonalInfoRecord,
  ProfileFormState
} from '@/types/modules/profile'
import { authNavigateBack, authReLaunch } from '@/utils/auth-router'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { computed, provide, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const TARGET_SCHOOL_IDS = [1, 2, 3, 4, 5, 6] as const
const IDENTIFICATION_IDS = [1, 2, 3, 4, 5] as const
const AGE_IDS = [1, 2, 3, 4, 5, 6] as const
const EDUCATION_EXPERIENCE_IDS = [1, 2, 3, 4] as const
const ABROAD_EXPERIENCE_IDS = [1, 2, 3] as const
const OCCUPATION_TYPE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
const INCOME_PERCENTAGE_IDS = [1, 2, 3, 4] as const
const GENDER_IDS = [1, 2] as const
const ENGLISH_LEVEL_IDS = [1, 2, 3, 4] as const

function pickerIndex<T extends readonly number[]>(ids: T, value: number) {
  const index = ids.indexOf(value as T[number])
  return Math.max(0, index)
}

function pickerLabel<T extends readonly number[]>(ids: T, value: number, labels: string[]) {
  const index = ids.indexOf(value as T[number])
  return index >= 0 ? labels[index] : ''
}

const PROFILE_SCHOOL = {
  WUHAN: 1,
  LIWAN: 2,
  SCIENCE_CITY: 3
} as const

const TARGET_DEPARTMENT_WUHAN_IDS = [1, 2, 3, 4] as const
const TARGET_DEPARTMENT_LIWAN_IDS = [5, 12, 7, 15, 16, 8, 13, 14, 6, 9, 10] as const
const TARGET_DEPARTMENT_SCIENCE_CITY_IDS = [5, 6, 11] as const
const INTENDED_PERIOD_IDS = [1, 2] as const
const GRADE_INTENTION_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const
const KNOW_SOURCE_IDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
] as const
const KNOW_SOURCE2_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const
const EDUCATIONAL_CONCEPT_IDS = [1, 2, 3, 4] as const
const HELPFUL_ACTIVITY_IDS = [1, 2, 3, 4, 5] as const
const CHANNEL_IDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
  28, 29
] as const

const KNOW_SOURCE_OTHER_ID = 19
const KNOW_SOURCE2_OTHER_ID = 15
const EDUCATIONAL_CONCEPT_OTHER_ID = 4
const HELPFUL_ACTIVITY_OTHER_ID = 5
const CHANNEL_OTHER_ID = 29
const OCCUPATION_TYPE_OTHER_ID = 9

interface ProfileValidationMessages {
  required: (field: string) => string
  maxLength: (max: number) => string
  mustBeNumber: string
}

function createEmptyProfileForm(): ProfileFormState {
  return {
    name_of_parent: '',
    target_school_programmes: 0,
    identification: 0,
    age: 0,
    target_department: [],
    education_experience: 0,
    studied_lived_or_worked_abroad: 0,
    occupation_type: 0,
    occupation_type_other: '',
    current_location: '',
    name_of_student: '',
    nationality_of_child: '',
    birthday: '',
    current_school: '',
    know_source: [],
    know_source_other: '',
    know_source2: [],
    know_source_other2: '',
    educational_concepts: [],
    educational_concepts_other: '',
    percentage_of_income: 0,
    helpful_activity_type: [],
    helpful_activity_type_other: '',
    grade_intentions: [],
    gender_of_child: 0,
    what_is_your_childs_current_level_of_english: 0,
    wechat_id: '',
    car_plate_number_if_drive: '',
    number_of_participants: '',
    channels: [],
    channels_other: '',
    intended_participation_period: []
  }
}

function getTargetDepartmentIds(schoolId: number): readonly number[] {
  if (schoolId === PROFILE_SCHOOL.WUHAN) {
    return TARGET_DEPARTMENT_WUHAN_IDS
  }
  if (schoolId === PROFILE_SCHOOL.LIWAN) {
    return TARGET_DEPARTMENT_LIWAN_IDS
  }
  if (schoolId === PROFILE_SCHOOL.SCIENCE_CITY) {
    return TARGET_DEPARTMENT_SCIENCE_CITY_IDS
  }
  return []
}

function isWuhanSchool(schoolId: number) {
  return schoolId === PROFILE_SCHOOL.WUHAN
}

function isLiwanSchool(schoolId: number) {
  return schoolId === PROFILE_SCHOOL.LIWAN
}

function isScienceCitySchool(schoolId: number) {
  return schoolId === PROFILE_SCHOOL.SCIENCE_CITY
}

function isOtherSchool(schoolId: number) {
  return schoolId > PROFILE_SCHOOL.SCIENCE_CITY
}

function includesChoiceValue(values: number[], choiceId: number) {
  return values.includes(choiceId)
}

function trimText(value: string, maxLength: number) {
  return value.trim().slice(0, maxLength)
}

function requireText(
  value: string,
  fieldLabel: string,
  maxLength: number,
  messages: { required: (field: string) => string; maxLength: (max: number) => string }
) {
  const trimmed = value.trim()
  if (!trimmed) {
    return messages.required(fieldLabel)
  }
  if (trimmed.length > maxLength) {
    return messages.maxLength(maxLength)
  }
  return ''
}

function requireSingleChoice(
  value: number,
  fieldLabel: string,
  allowedIds: readonly number[],
  messages: { required: (field: string) => string }
) {
  if (!allowedIds.includes(value)) {
    return messages.required(fieldLabel)
  }
  return ''
}

function requireMultiChoice(
  values: number[],
  fieldLabel: string,
  messages: { required: (field: string) => string }
) {
  if (!values.length) {
    return messages.required(fieldLabel)
  }
  return ''
}

function requireOtherText(
  values: number[],
  otherId: number,
  otherValue: string,
  fieldLabel: string,
  messages: { required: (field: string) => string; maxLength: (max: number) => string }
) {
  if (!includesChoiceValue(values, otherId)) {
    return ''
  }
  return requireText(otherValue, fieldLabel, 60, messages)
}

function validateProfileForm(
  form: ProfileFormState,
  labels: Record<string, string>,
  messages: ProfileValidationMessages
): string {
  const parentNameError = requireText(form.name_of_parent, labels.nameOfParent, 30, messages)
  if (parentNameError) {
    return parentNameError
  }

  if (
    !TARGET_SCHOOL_IDS.includes(form.target_school_programmes as (typeof TARGET_SCHOOL_IDS)[number])
  ) {
    return messages.required(labels.targetSchool)
  }

  const schoolId = form.target_school_programmes

  if (isWuhanSchool(schoolId)) {
    const wuhanErrors = [
      requireMultiChoice(form.target_department, labels.targetDepartment, messages),
      requireSingleChoice(
        form.education_experience,
        labels.educationExperience,
        EDUCATION_EXPERIENCE_IDS,
        messages
      ),
      requireText(form.current_location, labels.currentLocation, 30, messages),
      requireSingleChoice(
        form.percentage_of_income,
        labels.percentageOfIncome,
        INCOME_PERCENTAGE_IDS,
        messages
      ),
      requireSingleChoice(form.identification, labels.identification, IDENTIFICATION_IDS, messages),
      requireSingleChoice(form.age, labels.age, AGE_IDS, messages),
      requireSingleChoice(
        form.studied_lived_or_worked_abroad,
        labels.abroadExperience,
        ABROAD_EXPERIENCE_IDS,
        messages
      ),
      requireText(form.name_of_student, labels.nameOfStudent, 30, messages),
      requireText(form.nationality_of_child, labels.nationalityOfChild, 30, messages),
      form.birthday ? '' : messages.required(labels.birthday),
      requireText(form.current_school, labels.currentSchool, 30, messages),
      requireMultiChoice(form.know_source, labels.knowSource, messages),
      requireOtherText(
        form.know_source,
        KNOW_SOURCE_OTHER_ID,
        form.know_source_other,
        labels.knowSourceOther,
        messages
      ),
      requireMultiChoice(form.educational_concepts, labels.educationalConcepts, messages),
      requireOtherText(
        form.educational_concepts,
        EDUCATIONAL_CONCEPT_OTHER_ID,
        form.educational_concepts_other,
        labels.educationalConceptsOther,
        messages
      ),
      requireMultiChoice(form.helpful_activity_type, labels.helpfulActivity, messages),
      requireOtherText(
        form.helpful_activity_type,
        HELPFUL_ACTIVITY_OTHER_ID,
        form.helpful_activity_type_other,
        labels.helpfulActivityOther,
        messages
      )
    ]
    const firstWuhanError = wuhanErrors.find(Boolean)
    if (firstWuhanError) {
      return firstWuhanError
    }
  } else if (isLiwanSchool(schoolId)) {
    const liwanErrors = [
      requireMultiChoice(form.target_department, labels.targetDepartment, messages),
      requireMultiChoice(form.intended_participation_period, labels.intendedPeriod, messages),
      requireMultiChoice(form.grade_intentions, labels.gradeIntention, messages),
      requireText(form.name_of_student, labels.nameOfStudent, 30, messages),
      requireText(form.nationality_of_child, labels.nationalityOfChild, 30, messages),
      form.birthday ? '' : messages.required(labels.birthday),
      requireText(form.current_school, labels.currentSchool, 30, messages),
      requireMultiChoice(form.know_source2, labels.knowSource2, messages),
      requireOtherText(
        form.know_source2,
        KNOW_SOURCE2_OTHER_ID,
        form.know_source_other2,
        labels.knowSourceOther,
        messages
      ),
      requireMultiChoice(form.educational_concepts, labels.educationalConcepts, messages),
      requireOtherText(
        form.educational_concepts,
        EDUCATIONAL_CONCEPT_OTHER_ID,
        form.educational_concepts_other,
        labels.educationalConceptsOther,
        messages
      ),
      requireMultiChoice(form.helpful_activity_type, labels.helpfulActivity, messages),
      requireOtherText(
        form.helpful_activity_type,
        HELPFUL_ACTIVITY_OTHER_ID,
        form.helpful_activity_type_other,
        labels.helpfulActivityOther,
        messages
      )
    ]
    const firstLiwanError = liwanErrors.find(Boolean)
    if (firstLiwanError) {
      return firstLiwanError
    }
  } else if (isScienceCitySchool(schoolId)) {
    const participants = form.number_of_participants.trim()
    const scienceCityErrors = [
      requireMultiChoice(form.target_department, labels.targetDepartment, messages),
      requireText(form.name_of_student, labels.nameOfStudent, 30, messages),
      requireSingleChoice(form.gender_of_child, labels.genderOfChild, GENDER_IDS, messages),
      requireText(form.nationality_of_child, labels.nationalityOfChild, 30, messages),
      form.birthday ? '' : messages.required(labels.birthday),
      requireText(form.current_school, labels.currentSchool, 30, messages),
      requireSingleChoice(
        form.what_is_your_childs_current_level_of_english,
        labels.englishLevel,
        ENGLISH_LEVEL_IDS,
        messages
      ),
      requireText(form.wechat_id, labels.wechatId, 30, messages),
      !participants || Number(participants) < 1 ? messages.mustBeNumber : '',
      requireMultiChoice(form.channels, labels.channels, messages),
      requireOtherText(
        form.channels,
        CHANNEL_OTHER_ID,
        form.channels_other,
        labels.channelsOther,
        messages
      )
    ]
    const firstScienceCityError = scienceCityErrors.find(Boolean)
    if (firstScienceCityError) {
      return firstScienceCityError
    }
  } else if (isOtherSchool(schoolId)) {
    const otherErrors = [
      requireSingleChoice(form.identification, labels.identification, IDENTIFICATION_IDS, messages),
      requireSingleChoice(form.age, labels.age, AGE_IDS, messages),
      requireSingleChoice(
        form.studied_lived_or_worked_abroad,
        labels.abroadExperience,
        ABROAD_EXPERIENCE_IDS,
        messages
      ),
      requireText(form.name_of_student, labels.nameOfStudent, 30, messages),
      requireText(form.nationality_of_child, labels.nationalityOfChild, 30, messages),
      form.birthday ? '' : messages.required(labels.birthday),
      requireText(form.current_school, labels.currentSchool, 30, messages),
      requireMultiChoice(form.know_source, labels.knowSource, messages),
      requireOtherText(
        form.know_source,
        KNOW_SOURCE_OTHER_ID,
        form.know_source_other,
        labels.knowSourceOther,
        messages
      ),
      requireMultiChoice(form.educational_concepts, labels.educationalConcepts, messages),
      requireOtherText(
        form.educational_concepts,
        EDUCATIONAL_CONCEPT_OTHER_ID,
        form.educational_concepts_other,
        labels.educationalConceptsOther,
        messages
      ),
      requireMultiChoice(form.helpful_activity_type, labels.helpfulActivity, messages),
      requireOtherText(
        form.helpful_activity_type,
        HELPFUL_ACTIVITY_OTHER_ID,
        form.helpful_activity_type_other,
        labels.helpfulActivityOther,
        messages
      )
    ]
    const firstOtherError = otherErrors.find(Boolean)
    if (firstOtherError) {
      return firstOtherError
    }
  }

  return ''
}

function pickOtherText(values: number[], otherId: number, otherValue: string) {
  return includesChoiceValue(values, otherId) ? trimText(otherValue, 60) : ''
}

function buildProfilePayload(form: ProfileFormState): PersonalInfoPayload {
  const schoolId = form.target_school_programmes
  const base: PersonalInfoPayload = {
    name_of_parent: trimText(form.name_of_parent, 30),
    target_school_programmes: schoolId,
    identification: null,
    age: null,
    target_department: [],
    education_experience: null,
    studied_lived_or_worked_abroad: null,
    occupation_type: null,
    occupation_type_other: '',
    current_location: '',
    name_of_student: '',
    nationality_of_child: '',
    birthday: '',
    current_school: '',
    know_source: [],
    know_source_other: '',
    know_source2: [],
    know_source_other2: '',
    educational_concepts: [],
    educational_concepts_other: '',
    percentage_of_income: null,
    helpful_activity_type: [],
    helpful_activity_type_other: '',
    grade_intentions: [],
    gender_of_child: null,
    what_is_your_childs_current_level_of_english: null,
    wechat_id: '',
    car_plate_number_if_drive: '',
    number_of_participants: '',
    channels: [],
    channels_other: '',
    intended_participation_period: []
  }

  if (isWuhanSchool(schoolId)) {
    return {
      ...base,
      target_department: [...form.target_department],
      education_experience: form.education_experience || null,
      current_location: trimText(form.current_location, 30),
      percentage_of_income: form.percentage_of_income || null,
      identification: form.identification || null,
      age: form.age || null,
      studied_lived_or_worked_abroad: form.studied_lived_or_worked_abroad || null,
      occupation_type: form.occupation_type || null,
      occupation_type_other:
        form.occupation_type === OCCUPATION_TYPE_OTHER_ID
          ? trimText(form.occupation_type_other, 60)
          : '',
      name_of_student: trimText(form.name_of_student, 30),
      nationality_of_child: trimText(form.nationality_of_child, 30),
      birthday: form.birthday,
      current_school: trimText(form.current_school, 30),
      know_source: [...form.know_source],
      know_source_other: pickOtherText(
        form.know_source,
        KNOW_SOURCE_OTHER_ID,
        form.know_source_other
      ),
      educational_concepts: [...form.educational_concepts],
      educational_concepts_other: pickOtherText(
        form.educational_concepts,
        EDUCATIONAL_CONCEPT_OTHER_ID,
        form.educational_concepts_other
      ),
      helpful_activity_type: [...form.helpful_activity_type],
      helpful_activity_type_other: pickOtherText(
        form.helpful_activity_type,
        HELPFUL_ACTIVITY_OTHER_ID,
        form.helpful_activity_type_other
      )
    }
  }

  if (isLiwanSchool(schoolId)) {
    return {
      ...base,
      target_department: [...form.target_department],
      grade_intentions: [...form.grade_intentions],
      intended_participation_period: [...form.intended_participation_period],
      name_of_student: trimText(form.name_of_student, 30),
      nationality_of_child: trimText(form.nationality_of_child, 30),
      birthday: form.birthday,
      current_school: trimText(form.current_school, 30),
      know_source2: [...form.know_source2],
      know_source_other2: pickOtherText(
        form.know_source2,
        KNOW_SOURCE2_OTHER_ID,
        form.know_source_other2
      ),
      educational_concepts: [...form.educational_concepts],
      educational_concepts_other: pickOtherText(
        form.educational_concepts,
        EDUCATIONAL_CONCEPT_OTHER_ID,
        form.educational_concepts_other
      ),
      helpful_activity_type: [...form.helpful_activity_type],
      helpful_activity_type_other: pickOtherText(
        form.helpful_activity_type,
        HELPFUL_ACTIVITY_OTHER_ID,
        form.helpful_activity_type_other
      )
    }
  }

  if (isScienceCitySchool(schoolId)) {
    return {
      ...base,
      target_department: [...form.target_department],
      name_of_student: trimText(form.name_of_student, 30),
      gender_of_child: form.gender_of_child || null,
      nationality_of_child: trimText(form.nationality_of_child, 30),
      birthday: form.birthday,
      current_school: trimText(form.current_school, 30),
      what_is_your_childs_current_level_of_english:
        form.what_is_your_childs_current_level_of_english || null,
      wechat_id: trimText(form.wechat_id, 30),
      car_plate_number_if_drive: trimText(form.car_plate_number_if_drive, 30),
      number_of_participants: form.number_of_participants.trim(),
      channels: [...form.channels],
      channels_other: pickOtherText(form.channels, CHANNEL_OTHER_ID, form.channels_other)
    }
  }

  return {
    ...base,
    identification: form.identification || null,
    age: form.age || null,
    studied_lived_or_worked_abroad: form.studied_lived_or_worked_abroad || null,
    name_of_student: trimText(form.name_of_student, 30),
    nationality_of_child: trimText(form.nationality_of_child, 30),
    birthday: form.birthday,
    current_school: trimText(form.current_school, 30),
    know_source: [...form.know_source],
    know_source_other: pickOtherText(
      form.know_source,
      KNOW_SOURCE_OTHER_ID,
      form.know_source_other
    ),
    educational_concepts: [...form.educational_concepts],
    educational_concepts_other: pickOtherText(
      form.educational_concepts,
      EDUCATIONAL_CONCEPT_OTHER_ID,
      form.educational_concepts_other
    ),
    helpful_activity_type: [...form.helpful_activity_type],
    helpful_activity_type_other: pickOtherText(
      form.helpful_activity_type,
      HELPFUL_ACTIVITY_OTHER_ID,
      form.helpful_activity_type_other
    )
  }
}

function toNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((item) => Number(item)).filter((item) => Number.isFinite(item) && item > 0)
}

function applyProfileRecord(form: ProfileFormState, record: PersonalInfoRecord) {
  form.name_of_parent = record.name_of_parent || ''
  form.target_school_programmes = Number(record.target_school_programmes || 0)
  form.identification = Number(record.identification || 0)
  form.age = Number(record.age || 0)
  form.target_department = toNumberArray(record.target_department)
  form.education_experience = Number(record.education_experience || 0)
  form.studied_lived_or_worked_abroad = Number(record.studied_lived_or_worked_abroad || 0)
  form.occupation_type = Number(record.occupation_type || 0)
  form.occupation_type_other = record.occupation_type_other || ''
  form.current_location = record.current_location || ''
  form.name_of_student = record.name_of_student || ''
  form.nationality_of_child = record.nationality_of_child || ''
  form.birthday = record.birthday || ''
  form.current_school = record.current_school || ''
  form.know_source = toNumberArray(record.know_source)
  form.know_source_other = record.know_source_other || ''
  form.know_source2 = toNumberArray(record.know_source2)
  form.know_source_other2 = record.know_source_other2 || ''
  form.educational_concepts = toNumberArray(record.educational_concepts)
  form.educational_concepts_other = record.educational_concepts_other || ''
  form.percentage_of_income = Number(record.percentage_of_income || 0)
  form.helpful_activity_type = toNumberArray(record.helpful_activity_type)
  form.helpful_activity_type_other = record.helpful_activity_type_other || ''
  form.grade_intentions = toNumberArray(record.grade_intentions)
  form.gender_of_child = Number(record.gender_of_child || 0)
  form.what_is_your_childs_current_level_of_english = Number(
    record.what_is_your_childs_current_level_of_english || 0
  )
  form.wechat_id = record.wechat_id || ''
  form.car_plate_number_if_drive = record.car_plate_number_if_drive || ''
  form.number_of_participants = record.number_of_participants
    ? String(record.number_of_participants)
    : ''
  form.channels = toNumberArray(record.channels)
  form.channels_other = record.channels_other || ''
  form.intended_participation_period = toNumberArray(record.intended_participation_period)
}


const TARGET_SCHOOL_KEYS = [
  'profile.targetSchoolOptions.wuhan',
  'profile.targetSchoolOptions.liwan',
  'profile.targetSchoolOptions.scienceCity',
  'profile.targetSchoolOptions.tianhe',
  'profile.targetSchoolOptions.wenhuaIb',
  'profile.targetSchoolOptions.wenhuaALevel'
] as const

const IDENTIFICATION_KEYS = [
  'profile.identificationOptions.mother',
  'profile.identificationOptions.father',
  'profile.identificationOptions.sibling',
  'profile.identificationOptions.grandparent',
  'profile.identificationOptions.other'
] as const

const AGE_KEYS = [
  'profile.ageOptions.under30',
  'profile.ageOptions.age30to35',
  'profile.ageOptions.age35to40',
  'profile.ageOptions.age40to45',
  'profile.ageOptions.age45to50',
  'profile.ageOptions.age50up'
] as const

function buildOptionLabels(
  ids: readonly number[],
  keyPrefix: string,
  translate: (key: string) => string
) {
  return ids.map((id) => ({
    id,
    label: String(translate(`${keyPrefix}.${id}`))
  }))
}

function useProfile() {
  const { t } = useI18n()
  const { profile, isLoggedIn, restoreSession, fetchProfile } = useAuth()

  const form = reactive<ProfileFormState>(createEmptyProfileForm())

  const targetSchoolLabels = computed(() => TARGET_SCHOOL_KEYS.map((key) => String(t(key))))
  const identificationLabels = computed(() => IDENTIFICATION_KEYS.map((key) => String(t(key))))
  const ageLabels = computed(() => AGE_KEYS.map((key) => String(t(key))))

  const educationExperienceOptions = computed(() =>
    buildOptionLabels(EDUCATION_EXPERIENCE_IDS, 'profile.educationExperienceOptions', t)
  )
  const abroadExperienceOptions = computed(() =>
    buildOptionLabels(ABROAD_EXPERIENCE_IDS, 'profile.abroadExperienceOptions', t)
  )
  const occupationTypeOptions = computed(() =>
    buildOptionLabels(OCCUPATION_TYPE_IDS, 'profile.occupationTypeOptions', t)
  )
  const incomePercentageOptions = computed(() =>
    buildOptionLabels(INCOME_PERCENTAGE_IDS, 'profile.incomePercentageOptions', t)
  )
  const genderOptions = computed(() => buildOptionLabels(GENDER_IDS, 'profile.genderOptions', t))
  const englishLevelOptions = computed(() =>
    buildOptionLabels(ENGLISH_LEVEL_IDS, 'profile.englishLevelOptions', t)
  )
  const intendedPeriodOptions = computed(() =>
    buildOptionLabels(INTENDED_PERIOD_IDS, 'profile.intendedPeriodOptions', t)
  )
  const gradeIntentionOptions = computed(() =>
    buildOptionLabels(GRADE_INTENTION_IDS, 'profile.gradeIntentionOptions', t)
  )
  const knowSourceOptions = computed(() =>
    buildOptionLabels(KNOW_SOURCE_IDS, 'profile.knowSourceOptions', t)
  )
  const knowSource2Options = computed(() =>
    buildOptionLabels(KNOW_SOURCE2_IDS, 'profile.knowSource2Options', t)
  )
  const educationalConceptOptions = computed(() =>
    buildOptionLabels(EDUCATIONAL_CONCEPT_IDS, 'profile.educationalConceptOptions', t)
  )
  const helpfulActivityOptions = computed(() =>
    buildOptionLabels(HELPFUL_ACTIVITY_IDS, 'profile.helpfulActivityOptions', t)
  )
  const channelOptions = computed(() => buildOptionLabels(CHANNEL_IDS, 'profile.channelOptions', t))

  const targetDepartmentOptions = computed(() => {
    const ids = getTargetDepartmentIds(form.target_school_programmes)
    return buildOptionLabels(ids, 'profile.targetDepartmentOptions', t)
  })

  const showTargetDepartment = computed(
    () =>
      isWuhanSchool(form.target_school_programmes) ||
      isLiwanSchool(form.target_school_programmes) ||
      isScienceCitySchool(form.target_school_programmes)
  )
  const showIdentificationAge = computed(
    () =>
      !isLiwanSchool(form.target_school_programmes) &&
      !isScienceCitySchool(form.target_school_programmes)
  )
  const showWuhanFields = computed(() => isWuhanSchool(form.target_school_programmes))
  const showLiwanFields = computed(() => isLiwanSchool(form.target_school_programmes))
  const showScienceCityParentFields = computed(() =>
    isScienceCitySchool(form.target_school_programmes)
  )
  const showScienceCityGatheringFields = computed(() =>
    isScienceCitySchool(form.target_school_programmes)
  )
  const showKnowSource = computed(
    () =>
      isWuhanSchool(form.target_school_programmes) || isOtherSchool(form.target_school_programmes)
  )
  const showKnowSource2 = computed(() => isLiwanSchool(form.target_school_programmes))
  const showEducationalConcepts = computed(
    () => !isScienceCitySchool(form.target_school_programmes)
  )
  const showHelpfulActivity = computed(() => !isScienceCitySchool(form.target_school_programmes))
  const showStudentSection = computed(() => form.target_school_programmes > 0)
  const showGatheringSection = computed(() => form.target_school_programmes > 0)

  const showOccupationOther = computed(() => form.occupation_type === OCCUPATION_TYPE_OTHER_ID)
  const showKnowSourceOther = computed(() =>
    includesChoiceValue(form.know_source, KNOW_SOURCE_OTHER_ID)
  )
  const showKnowSource2Other = computed(() =>
    includesChoiceValue(form.know_source2, KNOW_SOURCE2_OTHER_ID)
  )
  const showEducationalConceptOther = computed(() =>
    includesChoiceValue(form.educational_concepts, EDUCATIONAL_CONCEPT_OTHER_ID)
  )
  const showHelpfulActivityOther = computed(() =>
    includesChoiceValue(form.helpful_activity_type, HELPFUL_ACTIVITY_OTHER_ID)
  )
  const showChannelOther = computed(() => includesChoiceValue(form.channels, CHANNEL_OTHER_ID))

  const validationLabels = computed(() => ({
    nameOfParent: String(t('profile.nameOfParent')),
    targetSchool: String(t('profile.targetSchool')),
    targetDepartment: String(t('profile.targetDepartment')),
    educationExperience: String(t('profile.educationExperience')),
    currentLocation: String(t('profile.currentLocation')),
    percentageOfIncome: String(t('profile.percentageOfIncome')),
    identification: String(t('profile.identification')),
    age: String(t('profile.age')),
    abroadExperience: String(t('profile.abroadExperience')),
    nameOfStudent: String(t('profile.nameOfStudent')),
    nationalityOfChild: String(t('profile.nationalityOfChild')),
    birthday: String(t('profile.birthday')),
    currentSchool: String(t('profile.currentSchool')),
    knowSource: String(t('profile.knowSource')),
    knowSource2: String(t('profile.knowSource')),
    knowSourceOther: String(t('profile.otherPlaceholder')),
    educationalConcepts: String(t('profile.educationalConcepts')),
    educationalConceptsOther: String(t('profile.otherPlaceholder')),
    helpfulActivity: String(t('profile.helpfulActivity')),
    helpfulActivityOther: String(t('profile.otherPlaceholder')),
    gradeIntention: String(t('profile.gradeIntention')),
    intendedPeriod: String(t('profile.intendedPeriod')),
    genderOfChild: String(t('profile.genderOfChild')),
    englishLevel: String(t('profile.englishLevel')),
    wechatId: String(t('profile.wechatId')),
    channels: String(t('profile.channels')),
    channelsOther: String(t('profile.otherPlaceholder'))
  }))

  function resetCampusFields(previousSchoolId: number) {
    if (previousSchoolId === form.target_school_programmes) {
      return
    }
    form.target_department = []
    form.identification = 0
    form.age = 0
    form.education_experience = 0
    form.studied_lived_or_worked_abroad = 0
    form.occupation_type = 0
    form.occupation_type_other = ''
    form.current_location = ''
    form.know_source = []
    form.know_source_other = ''
    form.know_source2 = []
    form.know_source_other2 = ''
    form.educational_concepts = []
    form.educational_concepts_other = ''
    form.percentage_of_income = 0
    form.helpful_activity_type = []
    form.helpful_activity_type_other = ''
    form.grade_intentions = []
    form.gender_of_child = 0
    form.what_is_your_childs_current_level_of_english = 0
    form.wechat_id = ''
    form.car_plate_number_if_drive = ''
    form.number_of_participants = ''
    form.channels = []
    form.channels_other = ''
    form.intended_participation_period = []
  }

  function handleTargetSchoolChange(event: { detail: { value: string | number } }) {
    const previousSchoolId = form.target_school_programmes
    const index = Number(event.detail.value)
    form.target_school_programmes = TARGET_SCHOOL_IDS[index] ?? 0
    resetCampusFields(previousSchoolId)
  }

  function handleSinglePickerChange(
    ids: readonly number[],
    event: { detail: { value: string | number } },
    assign: (value: number) => void
  ) {
    const index = Number(event.detail.value)
    assign(ids[index] ?? 0)
  }

  function loadFromRecord(record: PersonalInfoRecord) {
    applyProfileRecord(form, record)
  }

  function validate(): string {
    return validateProfileForm(form, validationLabels.value, {
      required: (field) => String(t('profile.fieldRequired', { field })),
      maxLength: (max) => String(t('profile.fieldMaxLength', { max })),
      mustBeNumber: String(t('profile.mustBeNumber'))
    })
  }

  function toPayload() {
    return buildProfilePayload(form)
  }

  const loading = ref(true)
  const submitting = ref(false)
  const error = ref('')

  const contentReady = computed(() => !loading.value && !error.value)
  const { pageEnterClass } = usePageEnter('slide-right', contentReady)
  const infoId = ref<string | number | null>(null)
  // 活动付费后引导完善个人信息：保存成功回我的页并带 activity_id 继续报名流程
  const paySuccessActivityId = ref('')

  function setPaySuccessActivityId(activityId: string) {
    paySuccessActivityId.value = activityId
  }

  const isCreate = computed(() => infoId.value === null)

  function handleIdentificationChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(IDENTIFICATION_IDS, event, (value) => {
      form.identification = value
    })
  }

  function handleAgeChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(AGE_IDS, event, (value) => {
      form.age = value
    })
  }

  function handleEducationExperienceChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(EDUCATION_EXPERIENCE_IDS, event, (value) => {
      form.education_experience = value
    })
  }

  function handleAbroadExperienceChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(ABROAD_EXPERIENCE_IDS, event, (value) => {
      form.studied_lived_or_worked_abroad = value
    })
  }

  function handleOccupationTypeChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(OCCUPATION_TYPE_IDS, event, (value) => {
      form.occupation_type = value
    })
  }

  function handleGenderChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(GENDER_IDS, event, (value) => {
      form.gender_of_child = value
    })
  }

  function handleEnglishLevelChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(ENGLISH_LEVEL_IDS, event, (value) => {
      form.what_is_your_childs_current_level_of_english = value
    })
  }

  function handleIncomePercentageChange(event: { detail: { value: string | number } }) {
    handleSinglePickerChange(INCOME_PERCENTAGE_IDS, event, (value) => {
      form.percentage_of_income = value
    })
  }

  function handleBirthdayChange(event: { detail: { value: string } }) {
    form.birthday = event.detail.value
  }

  async function loadPersonalInfo() {
    loading.value = true
    error.value = ''

    try {
      await restoreSession(true)
      if (!isLoggedIn.value) {
        error.value = t('mine.pleaseSignIn')
        return
      }
      await fetchProfile()
      const parentId = profile.value?.id
      if (!parentId) {
        error.value = t('profile.loadError')
        return
      }

      const response = await userApi.personalInfo.get(parentId)
      if (response.code === 401) {
        return
      }
      if (response.code !== 0 && response.code !== 404) {
        error.value = response.message || t('profile.loadError')
        return
      }
      // 404 表示家长尚未建档，走新建；有 data 则进入编辑
      if (response.data) {
        infoId.value = response.data.id
        loadFromRecord(response.data)
      } else {
        infoId.value = null
      }
    } catch (loadError) {
      error.value = loadError instanceof Error ? loadError.message : t('profile.loadError')
    } finally {
      loading.value = false
    }
  }

  function finishAfterSave() {
    if (paySuccessActivityId.value) {
      // 与旧版 gopaySuccess 一致：reLaunch 我的 Tab 并透传活动 id
      authReLaunch(
        `/pages/mine/index?activity_id=${encodeURIComponent(paySuccessActivityId.value)}`
      )
      return
    }
    authNavigateBack()
  }

  async function handleSubmit() {
    if (submitting.value) {
      return
    }

    const validationMessage = validate()
    if (validationMessage) {
      uni.showToast({ title: validationMessage, icon: 'none' })
      return
    }

    const parentId = profile.value?.id
    if (!parentId) {
      uni.showToast({ title: t('profile.saveFailed'), icon: 'none' })
      return
    }

    uni.showModal({
      title: '',
      content: isCreate.value ? t('profile.confirmCreate') : t('profile.confirmEdit'),
      confirmText: t('mine.confirm'),
      cancelText: t('mine.cancel'),
      success: async (result) => {
        if (!result.confirm) {
          return
        }

        submitting.value = true
        const wasCreate = isCreate.value
        try {
          const payload = toPayload()
          const response = wasCreate
            ? await userApi.personalInfo.post({ ...payload, parent_id: parentId })
            : await userApi.personalInfo.put(String(parentId), payload)

          if (response.code !== 0 || !response.data) {
            uni.showToast({ title: response.message || t('profile.saveFailed'), icon: 'none' })
            return
          }

          infoId.value = (response.data as PersonalInfoRecord).id
          loadFromRecord(response.data as PersonalInfoRecord)
          uni.showToast({
            title: wasCreate ? t('profile.submitSuccess') : t('profile.editSuccess'),
            icon: 'none',
            complete: finishAfterSave
          })
        } catch {
          uni.showToast({ title: t('profile.saveFailed'), icon: 'none' })
        } finally {
          submitting.value = false
        }
      }
    })
  }

  return {
    form,
    loading,
    submitting,
    error,
    contentReady,
    pageEnterClass,
    isCreate,
    targetSchoolLabels,
    identificationLabels,
    ageLabels,
    educationExperienceOptions,
    abroadExperienceOptions,
    occupationTypeOptions,
    incomePercentageOptions,
    genderOptions,
    englishLevelOptions,
    intendedPeriodOptions,
    gradeIntentionOptions,
    knowSourceOptions,
    knowSource2Options,
    educationalConceptOptions,
    helpfulActivityOptions,
    channelOptions,
    targetDepartmentOptions,
    showTargetDepartment,
    showIdentificationAge,
    showWuhanFields,
    showLiwanFields,
    showScienceCityParentFields,
    showScienceCityGatheringFields,
    showKnowSource,
    showKnowSource2,
    showEducationalConcepts,
    showHelpfulActivity,
    showStudentSection,
    showGatheringSection,
    showOccupationOther,
    showKnowSourceOther,
    showKnowSource2Other,
    showEducationalConceptOther,
    showHelpfulActivityOther,
    showChannelOther,
    handleTargetSchoolChange,
    handleIdentificationChange,
    handleAgeChange,
    handleEducationExperienceChange,
    handleAbroadExperienceChange,
    handleOccupationTypeChange,
    handleGenderChange,
    handleEnglishLevelChange,
    handleIncomePercentageChange,
    handleBirthdayChange,
    loadPersonalInfo,
    handleSubmit,
    setPaySuccessActivityId,
    TARGET_SCHOOL_IDS,
    IDENTIFICATION_IDS,
    AGE_IDS,
    EDUCATION_EXPERIENCE_IDS,
    ABROAD_EXPERIENCE_IDS,
    OCCUPATION_TYPE_IDS,
    INCOME_PERCENTAGE_IDS,
    GENDER_IDS,
    ENGLISH_LEVEL_IDS,
    pickerIndex,
    pickerLabel
  }
}



const { t } = useI18n()
const profileContext = reactive(useProfile())
provide('mineSubProfileForm', profileContext)

onLoad((query) => {
  if (typeof query?.gopaySuccess === 'string' && query.gopaySuccess) {
    profileContext.setPaySuccessActivityId(query.gopaySuccess)
  }
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.profileTitle') })
  void profileContext.loadPersonalInfo()
})
</script>

<style lang="scss">
/* profile 表单区块样式：子组件共用 */
.profile-page {
  &__section {
    padding: 24rpx;
    margin-bottom: 24rpx;
    background: #fff;
    border-radius: 16rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__section-title {
    display: block;
    margin-bottom: 24rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #111827;
  }

  &__field {
    margin-bottom: 24rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__label {
    display: block;
    margin-bottom: 12rpx;
    font-size: 28rpx;
    color: #374151;
  }

  &__input,
  &__picker {
    box-sizing: border-box;
    width: 100%;
    min-height: 88rpx;
    padding: 20rpx 24rpx;
    font-size: 28rpx;
    color: #111827;
    background: #f9fafb;
    border: 2rpx solid #e5e7eb;
    border-radius: 12rpx;
  }

  &__input--nested {
    margin-top: 16rpx;
  }

  &__picker {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__picker-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    &--placeholder {
      color: #9ca3af;
    }
  }

  &__picker-arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    margin-left: 12rpx;
  }

  &__placeholder {
    color: #9ca3af;
  }
}

</style>

<style scoped lang="scss">
.profile-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fb;

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    padding: 24rpx;
  }

  &__footer {
    flex-shrink: 0;
    padding: 24rpx;
    background: #f5f7fb;
  }

  &__submit {
    width: 100%;
    height: 88rpx;
    font-size: 30rpx;
    line-height: 88rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 44rpx;

    &::after {
      border: none;
    }
  }
}
</style>

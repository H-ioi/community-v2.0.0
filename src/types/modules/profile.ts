/** 个人信息表单编辑态（profile 页 provide 上下文） */
export interface ProfileFormState {
  name_of_parent: string
  target_school_programmes: number
  identification: number
  age: number
  target_department: number[]
  education_experience: number
  studied_lived_or_worked_abroad: number
  occupation_type: number
  occupation_type_other: string
  current_location: string
  name_of_student: string
  nationality_of_child: string
  birthday: string
  current_school: string
  know_source: number[]
  know_source_other: string
  know_source2: number[]
  know_source_other2: string
  educational_concepts: number[]
  educational_concepts_other: string
  percentage_of_income: number
  helpful_activity_type: number[]
  helpful_activity_type_other: string
  grade_intentions: number[]
  gender_of_child: number
  what_is_your_childs_current_level_of_english: number
  wechat_id: string
  car_plate_number_if_drive: string
  number_of_participants: string
  channels: number[]
  channels_other: string
  intended_participation_period: number[]
}

export type ProfileOptionItem = { id: number; label: string }

/** profile.vue → 子区块 inject('mineSubProfileForm') */
export interface ProfileFormProvide {
  form: ProfileFormState
  targetSchoolLabels: string[]
  identificationLabels: string[]
  ageLabels: string[]
  educationExperienceOptions: ProfileOptionItem[]
  abroadExperienceOptions: ProfileOptionItem[]
  occupationTypeOptions: ProfileOptionItem[]
  incomePercentageOptions: ProfileOptionItem[]
  genderOptions: ProfileOptionItem[]
  englishLevelOptions: ProfileOptionItem[]
  intendedPeriodOptions: ProfileOptionItem[]
  gradeIntentionOptions: ProfileOptionItem[]
  knowSourceOptions: ProfileOptionItem[]
  knowSource2Options: ProfileOptionItem[]
  educationalConceptOptions: ProfileOptionItem[]
  helpfulActivityOptions: ProfileOptionItem[]
  channelOptions: ProfileOptionItem[]
  targetDepartmentOptions: ProfileOptionItem[]
  showTargetDepartment: boolean
  showIdentificationAge: boolean
  showWuhanFields: boolean
  showLiwanFields: boolean
  showScienceCityParentFields: boolean
  showScienceCityGatheringFields: boolean
  showKnowSource: boolean
  showKnowSource2: boolean
  showEducationalConcepts: boolean
  showHelpfulActivity: boolean
  showStudentSection: boolean
  showGatheringSection: boolean
  showOccupationOther: boolean
  showKnowSourceOther: boolean
  showKnowSource2Other: boolean
  showEducationalConceptOther: boolean
  showHelpfulActivityOther: boolean
  showChannelOther: boolean
  handleTargetSchoolChange: (event: { detail: { value: string | number } }) => void
  handleIdentificationChange: (event: { detail: { value: string | number } }) => void
  handleAgeChange: (event: { detail: { value: string | number } }) => void
  handleEducationExperienceChange: (event: { detail: { value: string | number } }) => void
  handleAbroadExperienceChange: (event: { detail: { value: string | number } }) => void
  handleOccupationTypeChange: (event: { detail: { value: string | number } }) => void
  handleGenderChange: (event: { detail: { value: string | number } }) => void
  handleEnglishLevelChange: (event: { detail: { value: string | number } }) => void
  handleIncomePercentageChange: (event: { detail: { value: string | number } }) => void
  handleBirthdayChange: (event: { detail: { value: string } }) => void
  TARGET_SCHOOL_IDS: readonly number[]
  IDENTIFICATION_IDS: readonly number[]
  AGE_IDS: readonly number[]
  EDUCATION_EXPERIENCE_IDS: readonly number[]
  ABROAD_EXPERIENCE_IDS: readonly number[]
  OCCUPATION_TYPE_IDS: readonly number[]
  INCOME_PERCENTAGE_IDS: readonly number[]
  GENDER_IDS: readonly number[]
  ENGLISH_LEVEL_IDS: readonly number[]
  pickerIndex: (ids: readonly number[], value: number) => number
  pickerLabel: (ids: readonly number[], value: number, labels: string[]) => string
}

/** 家长个人资料（对齐旧 own_info / activity/personal-info） */
export interface PersonalInfoPayload {
  parent_id?: string
  name_of_parent: string
  target_school_programmes: number
  identification?: number | null
  age?: number | null
  target_department?: number[]
  education_experience?: number | null
  studied_lived_or_worked_abroad?: number | null
  occupation_type?: number | null
  occupation_type_other?: string
  current_location?: string
  name_of_student?: string
  nationality_of_child?: string
  birthday?: string
  current_school?: string
  know_source?: number[]
  know_source_other?: string
  know_source2?: number[]
  know_source_other2?: string
  educational_concepts?: number[]
  educational_concepts_other?: string
  percentage_of_income?: number | null
  helpful_activity_type?: number[]
  helpful_activity_type_other?: string
  grade_intentions?: number[]
  gender_of_child?: number | null
  what_is_your_childs_current_level_of_english?: number | null
  wechat_id?: string
  car_plate_number_if_drive?: string
  number_of_participants?: string
  channels?: number[]
  channels_other?: string
  intended_participation_period?: number[]
}

export interface PersonalInfoRecord extends PersonalInfoPayload {
  id: string | number
}

<template>
  <view class="add-student-page">
    <template v-if="isRegisterFlow">
      <page-nav-bar title-key="nav.registerStudentInfoTitle" variant="light" />
      <page-skeleton v-if="pageLoading" />

      <error-state
        v-else-if="pageError"
        class="add-student-page__empty"
        :title="t('auth.addStudentLoadError')"
        :description="pageError"
        @retry="retryLoad" />

      <view v-else class="add-student-page__body" :class="pageEnterClass">
        <add-student-form-list
          v-model="students"
          :querying-id="queryingId"
          :student-type-labels="studentTypeLabels"
          :gender-labels="genderLabels"
          :yes-no-labels="yesNoLabels"
          :today-date="todayDate"
          @remove="removeStudentForm"
          @add="addStudentForm"
          @student-type-change="handleStudentTypeChange"
          @not-isa-gender-change="(id, event) => handleGenderChange(id, event, 'notIsa')"
          @adult-gender-change="(id, event) => handleGenderChange(id, event, 'adult')"
          @birth-change="handleBirthChange"
          @isa-parent-change="handleIsaParentChange"
          @query-student="queryStudentNumber" />
      </view>

      <view v-if="!pageLoading && !pageError" class="add-student-page__footer">
        <button
          class="add-student-page__submit add-student-page__submit--secondary motion-pressable"
          @tap="skipToRegister">
          {{ t('auth.registerSkipGuest') }}
        </button>
        <button class="add-student-page__submit motion-pressable" @tap="handleRegisterNextStep">
          {{ t('auth.nextStep') }}
        </button>
      </view>
    </template>

    <auth-gate v-else>
      <page-nav-bar title-key="nav.addStudentTitle" variant="light" />
      <page-skeleton v-if="pageLoading" />

      <error-state
        v-else-if="pageError"
        class="add-student-page__empty"
        :title="t('auth.addStudentLoadError')"
        :description="pageError"
        @retry="retryLoad" />

      <view v-else class="add-student-page__body" :class="pageEnterClass">
        <add-student-form-list
          v-model="students"
          :querying-id="queryingId"
          :student-type-labels="studentTypeLabels"
          :gender-labels="genderLabels"
          :yes-no-labels="yesNoLabels"
          :today-date="todayDate"
          @remove="removeStudentForm"
          @add="addStudentForm"
          @student-type-change="handleStudentTypeChange"
          @not-isa-gender-change="(id, event) => handleGenderChange(id, event, 'notIsa')"
          @adult-gender-change="(id, event) => handleGenderChange(id, event, 'adult')"
          @birth-change="handleBirthChange"
          @isa-parent-change="handleIsaParentChange"
          @query-student="queryStudentNumber" />
      </view>

      <view v-if="!pageLoading && !pageError" class="add-student-page__footer">
        <button
          class="add-student-page__submit motion-pressable"
          :loading="submitting"
          :disabled="submitting"
          @tap="handleSubmit">
          {{ t('auth.addStudentSubmit') }}
        </button>
      </view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import { studentApi } from '@/api'
import AuthGate from '@/components/common/auth-gate.vue'
import ErrorState from '@/components/common/error-state.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import PageSkeleton from '@/components/common/page-skeleton.vue'
import {
  StudentType,
  type AddStudentForm,
  type DatePickerChangeEvent,
  type PickerChangeEvent,
  type StudentTypeValue
} from '@/pages/auth/components/add-student-form-shared'
import AddStudentFormList from '@/pages/auth/components/add-student-form-list.vue'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type { RegisterGuestStudent } from '@/types/modules/user'
import { HOME_PAGE, authNavigateBack, authReLaunch, buildUrl } from '@/utils/auth-router'
import { setNavDirection } from '@/utils/storage'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

let nextFormId = 1

const REGISTER_PENDING_STUDENTS_KEY = 'cm_register_pending_students'

const { t } = useI18n()
const userStore = useUserStore()

const pageLoading = ref(false)
const pageError = ref('')
const submitting = ref(false)
const queryingId = ref(-1)
const returnFrom = ref('')
const pageFrom = ref('')
const flow = ref('')

const students = ref<AddStudentForm[]>([])

const isRegisterFlow = computed(() => flow.value === 'register')

const contentReady = computed(() => !pageLoading.value && !pageError.value)
const { pageEnterClass } = usePageEnter('slide-up', contentReady)

const studentTypeLabels = computed(() => [
  t('auth.studentTypeIsa'),
  t('auth.studentTypeNotIsa'),
  t('auth.studentTypeAdult')
])
const genderLabels = computed(() => [t('auth.genderMale'), t('auth.genderFemale')])
const yesNoLabels = computed(() => [t('auth.yes'), t('auth.no')])

const todayDate = computed(() => {
  const today = new Date()
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-')
})

onLoad((query) => {
  returnFrom.value = typeof query?.from === 'string' ? query.from : ''
  pageFrom.value = typeof query?.pageFrom === 'string' ? query.pageFrom : ''
  flow.value = typeof query?.flow === 'string' ? query.flow : ''
  initPage()
})

onShow(() => {
  uni.setNavigationBarTitle({
    title: t(isRegisterFlow.value ? 'nav.registerStudentInfoTitle' : 'nav.addStudentTitle')
  })
})

function createStudentForm(): AddStudentForm {
  const id = nextFormId
  nextFormId += 1
  return {
    id,
    studentType: StudentType.isa,
    isa: { admissionNo: '', info: null },
    notIsa: { name: '', gender: 0, birth: '', school: '' },
    adult: { name: '', gender: 0, isIsaParent: 0 }
  }
}

function initPage() {
  pageLoading.value = true
  pageError.value = ''
  try {
    students.value = [createStudentForm()]
  } catch (error) {
    pageError.value = error instanceof Error ? error.message : t('auth.addStudentLoadError')
  } finally {
    pageLoading.value = false
  }
}

function retryLoad() {
  initPage()
}

function addStudentForm() {
  students.value.push(createStudentForm())
}

function removeStudentForm(id: number) {
  if (students.value.length <= 1) {
    return
  }
  students.value = students.value.filter((item) => item.id !== id)
}

function handleStudentTypeChange(id: number, event: PickerChangeEvent) {
  const student = students.value.find((item) => item.id === id)
  if (!student) {
    return
  }
  student.studentType = (Number(event.detail.value) + 1) as StudentTypeValue
}

function handleGenderChange(id: number, event: PickerChangeEvent, target: 'notIsa' | 'adult') {
  const student = students.value.find((item) => item.id === id)
  if (!student) {
    return
  }
  const gender = Number(event.detail.value) + 1
  if (target === 'notIsa') {
    student.notIsa.gender = gender
    return
  }
  student.adult.gender = gender
}

function handleBirthChange(id: number, event: DatePickerChangeEvent) {
  const student = students.value.find((item) => item.id === id)
  if (!student) {
    return
  }
  student.notIsa.birth = event.detail.value
}

function handleIsaParentChange(id: number, event: PickerChangeEvent) {
  const student = students.value.find((item) => item.id === id)
  if (!student) {
    return
  }
  student.adult.isIsaParent = Number(event.detail.value) + 1
}

async function queryStudentNumber(student: AddStudentForm) {
  const admissionNo = student.isa.admissionNo.trim()
  if (!admissionNo || queryingId.value === student.id) {
    return
  }
  queryingId.value = student.id
  try {
    const response = await studentApi.searchByAdmissionNo.get(admissionNo)
    if (response.code !== 0 || !response.data) {
      student.isa.info = null
      uni.showToast({
        title: response.message || t('auth.studentNotFound'),
        icon: 'none'
      })
      return
    }
    student.isa.info = response.data
  } catch (error) {
    student.isa.info = null
    const message = error instanceof Error ? error.message : t('auth.studentNotFound')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    queryingId.value = -1
  }
}

function validateIsaStudent(student: AddStudentForm): string | null {
  const admissionNo = student.isa.admissionNo.trim()
  if (!admissionNo) {
    return t('auth.admissionNoRequired')
  }
  if (!student.isa.info) {
    return t('auth.studentQueryRequired')
  }
  if (student.isa.info.admission_no && student.isa.info.admission_no !== admissionNo) {
    return t('auth.admissionNoMismatch')
  }
  return null
}

function validateNamedStudent(
  name: string,
  gender: number,
  extraCheck?: () => string | null
): string | null {
  const trimmedName = name.trim()
  if (!trimmedName) {
    return t('auth.studentNameRequired')
  }
  if (trimmedName.length < 2 || trimmedName.length > 15) {
    return t('auth.studentNameLength')
  }
  if (gender !== 1 && gender !== 2) {
    return t('auth.genderRequired')
  }
  return extraCheck ? extraCheck() : null
}

function validateForm(): string | null {
  if (students.value.length === 0) {
    return t('auth.addStudentFormRequired')
  }
  const nameSet = new Set<string>()
  for (const student of students.value) {
    if (student.studentType === StudentType.isa) {
      const error = validateIsaStudent(student)
      if (error) {
        return error
      }
      continue
    }
    if (student.studentType === StudentType.notIsa) {
      const error = validateNamedStudent(student.notIsa.name, student.notIsa.gender, () => {
        if (!student.notIsa.birth) {
          return t('auth.birthdateRequired')
        }
        if (!student.notIsa.school.trim()) {
          return t('auth.schoolRequired')
        }
        if (student.notIsa.school.trim().length > 30) {
          return t('auth.schoolLength')
        }
        return null
      })
      if (error) {
        return error
      }
      const normalized = student.notIsa.name.trim().toLowerCase()
      if (nameSet.has(normalized)) {
        return t('auth.duplicateStudentName')
      }
      nameSet.add(normalized)
      continue
    }
    const error = validateNamedStudent(student.adult.name, student.adult.gender, () => {
      if (student.adult.isIsaParent !== 1 && student.adult.isIsaParent !== 2) {
        return t('auth.isIsaParentRequired')
      }
      return null
    })
    if (error) {
      return error
    }
    const normalized = student.adult.name.trim().toLowerCase()
    if (nameSet.has(normalized)) {
      return t('auth.duplicateStudentName')
    }
    nameSet.add(normalized)
  }
  return null
}

function buildBindPayload(): RegisterGuestStudent[] {
  return students.value.map((student) => {
    if (student.studentType === StudentType.isa) {
      return {
        is_isa: true,
        admission_no: student.isa.admissionNo.trim()
      }
    }
    if (student.studentType === StudentType.notIsa) {
      const name = student.notIsa.name.trim()
      return {
        is_isa: false,
        cn_name: name,
        en_name: name,
        birthdate: student.notIsa.birth,
        gender: student.notIsa.gender,
        school_name: student.notIsa.school.trim()
      }
    }
    const name = student.adult.name.trim()
    return {
      is_isa: false,
      cn_name: name,
      en_name: name,
      gender: student.adult.gender,
      is_isa_parent: student.adult.isIsaParent === 1,
      year_group: 'YN'
    }
  })
}

function buildDefaultGuestStudent(): RegisterGuestStudent {
  return {
    is_isa: false,
    cn_name: 'Guest',
    en_name: 'Guest',
    birthdate: todayDate.value,
    gender: 1,
    school_name: ' '
  }
}

function goRegisterPage(studentsToRegister: RegisterGuestStudent[]) {
  uni.setStorageSync(REGISTER_PENDING_STUDENTS_KEY, JSON.stringify(studentsToRegister))
  const query: Record<string, string> = {}
  if (pageFrom.value) {
    query.pageFrom = pageFrom.value
  }
  setNavDirection('forward')
  uni.navigateTo({ url: buildUrl('/pages/auth/register', query) })
}

function skipToRegister() {
  goRegisterPage([buildDefaultGuestStudent()])
}

function handleRegisterNextStep() {
  const validationError = validateForm()
  if (validationError) {
    uni.showToast({ title: validationError, icon: 'none' })
    return
  }
  goRegisterPage(buildBindPayload())
}

function finishAfterBind() {
  if (pageFrom.value === 'activity_details') {
    uni.navigateBack({ delta: 4 })
    return
  }
  if (returnFrom.value === 'register-success') {
    authReLaunch(HOME_PAGE)
    return
  }
  authNavigateBack()
}

async function handleSubmit() {
  const validationError = validateForm()
  if (validationError) {
    uni.showToast({ title: validationError, icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const response = await authApi.bindStudents.post(buildBindPayload())
    if (response.code !== 0) {
      uni.showToast({
        title: response.message || t('auth.addStudentFailed'),
        icon: 'none'
      })
      return
    }

    await userStore.fetchStudents().catch(() => undefined)
    await userStore.fetchSchoolContentUnread().catch(() => undefined)
    uni.showToast({
      title: t('auth.addStudentSuccess'),
      icon: 'none',
      complete: () => {
        finishAfterBind()
      }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : t('auth.addStudentFailed')
    uni.showToast({ title: message, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.add-student-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
  background: #f5f5f5;

  &__empty {
    margin-top: 80rpx;
  }

  &__body {
    padding: 40rpx;
  }

  &__footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    padding: 16rpx 40rpx calc(40rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -4rpx 14rpx rgb(0 0 0 / 15%);
  }

  &__submit {
    box-sizing: border-box;
    width: 100%;
    height: 90rpx;
    margin: 0;
    padding: 0;
    font-size: 34rpx;
    font-weight: 500;
    line-height: 90rpx;
    color: #fff;
    background: #2a3f54;
    border: none;
    border-radius: 100rpx;

    &::after {
      border: none;
    }

    &--secondary {
      color: #2a3f54;
      background: #fff;
      border: 2rpx solid #2a3f54;
    }
  }
}
</style>

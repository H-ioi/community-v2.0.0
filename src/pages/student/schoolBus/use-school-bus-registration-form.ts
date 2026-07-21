import { schoolBusApi } from '@/api'
import { useStudentContext } from '@/composables/use-student-context'
import type {
  SchoolBusLineRaw,
  SchoolBusOrderParentInfo,
  SchoolBusOrderWeekSchedule,
  SchoolBusPickupMethod,
  SchoolBusProtocolInfo,
  SchoolBusSection
} from '@/types/modules/school-bus'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, reactive, ref, watch, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatRidingWeekDayDisplay } from './format-riding-week-day'
import {
  buildSubmitOrderLines,
  getDefaultRidingWeekDays,
  getFormLineMergeKey,
  getRidingWeekDayValues,
  groupApiOrderLinesByMergeKey,
  mergeRidingWeekDays,
  type SchoolBusFormLineDraft
} from './order-line-merge'

interface StationOption {
  text: string
  value: string | number
  stationId: string | number
  weekDaysId: string | number | null
}

interface RegistrationFormProps {
  formType?: 'add' | 'edit'
  orderId?: string | number
  sectionId?: string | number
  schoolId?: string
}

type RegistrationFormEmit = {
  (
    event: 'submitted',
    payload: { orderId?: string | number; sectionId?: string | number; externId: string }
  ): void
  (event: 'toHistory'): void
}

export function useSchoolBusRegistrationForm(
  props: RegistrationFormProps,
  emit: RegistrationFormEmit,
  protocolSectionRef: Ref<{ getValueForSubmit: () => string } | null>
) {
  const { t, locale } = useI18n()
  const { currentStudent, fetchStudents } = useStudentContext()

  const emptyListImageUrl = getMediaUrl('null_list.png')

  const viewApplicationHistoryLabel = computed(() => {
    const key = 'schoolBus.viewApplicationHistory'
    const translated = t(key)
    if (translated === key) {
      return locale.value === 'zh-CN' ? '查看申请记录' : 'View Application History'
    }
    return translated
  })

  const estimatedTotalLabel = computed(() => {
    const key = 'schoolBus.estimatedTotal'
    const translated = t(key)
    if (translated === key) {
      return locale.value === 'zh-CN' ? '预估总价' : 'Estimated Total'
    }
    return translated
  })

  const loading = ref(false)
  const initialized = ref(false)
  const submitting = ref(false)
  const error = ref('')
  const missingStudent = ref(false)
  const externId = ref('')
  const admissionNo = ref('')
  const isaSchoolId = ref<string | number | null>(null)
  const section = ref<SchoolBusSection | null>(null)
  const lineOptions = ref<Array<{ id: string | number; text: string; visible?: boolean }>>([])
  const pickupMethods = ref<SchoolBusPickupMethod[]>([])
  const pickupMethodIndex = ref(-1)
  const protocolInfo = ref<SchoolBusProtocolInfo | null>(null)
  const canApply = ref(true)
  const orderExist = ref(false)
  const isInPeriod = ref(true)
  const amountDue = ref<number | null>(null)
  const agreedToTerms = ref(false)
  const signImageUrl = ref('')
  const parents = ref<SchoolBusOrderParentInfo[]>([
    { pickupRelationships: '', pickupPhone: '', pickupImageUrl: '' }
  ])
  const weekStationCache = reactive<Record<string, SchoolBusOrderWeekSchedule[]>>({})

  const emptyLine = (id: string, canShow = false): SchoolBusFormLineDraft => ({
    id,
    canShow,
    lineId: null,
    lineName: '',
    lineType: null,
    lineTypeName: '',
    weekDaysId: null,
    stationPriceId: null,
    stationId: null,
    stationName: '',
    ridingWeekDay: ''
  })

  const ordeLineList = reactive<SchoolBusFormLineDraft[]>([
    emptyLine('1', true),
    emptyLine('2', false)
  ])

  const visibleLineDrafts = computed(() =>
    ordeLineList.filter((item, index) => item.canShow && !shouldHideMergedLineCard(index))
  )

  const pickupMethodLabels = computed(() =>
    pickupMethods.value.map((item) => {
      if (locale.value === 'zh-CN') {
        return item.cnLabel || item.label || String(item.value ?? '')
      }
      return item.enLabel || item.label || String(item.value ?? '')
    })
  )

  const pickupMethodDisplay = computed(() => {
    if (pickupMethodIndex.value < 0) {
      return ''
    }
    return pickupMethodLabels.value[pickupMethodIndex.value] || ''
  })

  const selectedPickupValue = computed(() => {
    if (pickupMethodIndex.value < 0) {
      return undefined
    }
    return pickupMethods.value[pickupMethodIndex.value]?.value
  })

  const isGuardianPickup = computed(() => String(selectedPickupValue.value) === '2')
  const hasFilledLine = computed(() => buildSubmitOrderLines([...ordeLineList]).length > 0)

  const signatureCanvasId = computed(() => `school-bus-reg-sign-${props.formType ?? 'add'}`)

  const showProtocolSection = computed(
    () =>
      Boolean(protocolInfo.value?.needSign || protocolInfo.value?.documentUrl) ||
      props.formType === 'edit'
  )

  const needSign = computed(() =>
    Boolean(protocolInfo.value?.needSign || props.formType === 'edit')
  )

  const applyBlockedHint = computed(() => {
    if (orderExist.value) {
      return t('schoolBus.orderExistHint')
    }
    if (!isInPeriod.value) {
      return t('schoolBus.periodEndedHint')
    }
    return t('schoolBus.cannotApplyHint')
  })

  const showFooter = computed(() => {
    if (props.formType === 'edit') {
      return true
    }
    return canApply.value
  })

  const canSubmit = computed(() => {
    if (props.formType === 'add' && !canApply.value) {
      return false
    }
    if (!hasFilledLine.value || pickupMethodIndex.value < 0) {
      return false
    }
    if (isGuardianPickup.value) {
      const invalid = parents.value.some((item) => !item.pickupRelationships || !item.pickupPhone)
      if (invalid) {
        return false
      }
    }
    const needSignValue = protocolInfo.value?.needSign || props.formType === 'edit'
    if (needSignValue && !signImageUrl.value) {
      return false
    }
    if (protocolInfo.value?.documentUrl && !agreedToTerms.value && props.formType === 'add') {
      return false
    }
    return true
  })

  function pickName(en?: string, cn?: string): string {
    if (locale.value === 'zh-CN') {
      return cn || en || ''
    }
    return en || cn || ''
  }

  function frequencyHint(lineType: string | null): string {
    if (lineType === '0') {
      return t('schoolBus.everydayDesc')
    }
    if (lineType === '1') {
      return t('schoolBus.weeklyDesc')
    }
    if (lineType === '2') {
      return t('schoolBus.singleDayDesc')
    }
    return ''
  }

  function frequencyLabel(type: string | number | null | undefined): string {
    if (String(type) === '0') {
      return t('schoolBus.everyday')
    }
    if (String(type) === '1') {
      return t('schoolBus.weekly')
    }
    if (String(type) === '2') {
      return t('schoolBus.singleDay')
    }
    return ''
  }

  function shouldHideMergedLineCard(index: number): boolean {
    if (index <= 0) {
      return false
    }
    const prev = ordeLineList[index - 1]
    const curr = ordeLineList[index]
    if (!prev?.canShow || !curr?.canShow) {
      return false
    }
    const prevKey = getFormLineMergeKey(prev)
    const currKey = getFormLineMergeKey(curr)
    return Boolean(
      prevKey && currKey && prevKey === currKey && prev.ridingWeekDay && curr.ridingWeekDay
    )
  }

  function formatLineWeekDisplay(lineIndex: number): string {
    const line = ordeLineList[lineIndex]
    if (!line || shouldHideMergedLineCard(lineIndex)) {
      return ''
    }
    const next = ordeLineList[lineIndex + 1]
    let rawWeekDay: string
    if (
      next?.canShow &&
      getFormLineMergeKey(line) &&
      getFormLineMergeKey(line) === getFormLineMergeKey(next)
    ) {
      const days = new Set<string>()
      ;[line, next].forEach((item) => {
        getRidingWeekDayValues(item.ridingWeekDay, item.lineType).forEach((day) => days.add(day))
      })
      rawWeekDay = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].filter((day) => days.has(day)).join(',')
    } else {
      rawWeekDay = getRidingWeekDayValues(line.ridingWeekDay, line.lineType).join(',')
    }
    return formatRidingWeekDayDisplay(rawWeekDay, t, String(locale.value))
  }

  function resolveStudent(student: StudentItem | null) {
    if (!student) {
      return null
    }
    const no = student.admission_no || student.admissonNo || ''
    const id = student.school?.extern_id || student.school?.externId || ''
    if (!no || !id) {
      return null
    }
    return { admissionNo: no, externId: id }
  }

  function resetDownstream(line: SchoolBusFormLineDraft, from: 'lineId' | 'lineType') {
    if (from === 'lineId') {
      line.lineType = null
      line.lineTypeName = ''
    }
    if (from === 'lineId' || from === 'lineType') {
      line.ridingWeekDay = ''
    }
    line.weekDaysId = null
    line.stationPriceId = null
    line.stationId = null
    line.stationName = ''
  }

  function removeSecondLine() {
    Object.assign(ordeLineList[1], emptyLine('2', false))
    void refreshPrice()
  }

  function updateParent(index: number, field: keyof SchoolBusOrderParentInfo, value: string) {
    const target = parents.value[index]
    if (!target) {
      return
    }
    target[field] = value
  }

  function addParent() {
    parents.value.push({ pickupRelationships: '', pickupPhone: '', pickupImageUrl: '' })
  }

  function removeParent(index: number) {
    if (index <= 0 || parents.value.length <= 1) {
      return
    }
    parents.value.splice(index, 1)
  }

  async function ensureIsaSchoolId() {
    if (isaSchoolId.value != null || !externId.value) {
      return isaSchoolId.value
    }
    const response = await schoolBusApi.schoolId.get({ externId: externId.value })
    if (response.code === 0) {
      isaSchoolId.value = response.data
    }
    return isaSchoolId.value
  }

  async function loadWeekSchedules(lineId: string | number) {
    const key = String(lineId)
    if (weekStationCache[key]) {
      return weekStationCache[key]
    }
    const schoolId = await ensureIsaSchoolId()
    if (schoolId == null) {
      return []
    }
    const response = await schoolBusApi.orderStationList.get({
      schoolIds: schoolId,
      lineId: Number(lineId)
    })
    const list = response.code === 0 ? response.data : []
    weekStationCache[key] = list
    return list
  }

  function resolveStationList(
    weekDaysList: SchoolBusOrderWeekSchedule[],
    ridingWeekDay: string,
    lineType: string | null
  ): StationOption[] {
    const ridingDays = getRidingWeekDayValues(ridingWeekDay, lineType)
    if (!ridingDays.length || !weekDaysList.length) {
      return []
    }
    const matched = weekDaysList.filter((item) => {
      const days = String(item.weekDays || '')
        .split(',')
        .map((day) => day.trim())
        .filter(Boolean)
      return days.some((day) => ridingDays.includes(day))
    })
    if (!matched.length) {
      return []
    }
    const maps = matched.map((schedule) => {
      const stationMap = new Map<string | number, StationOption>()
      ;(schedule.stationPrices || []).forEach((price) => {
        const dto = price.busStationDTO
        if (!dto || dto.id == null) {
          return
        }
        if (!stationMap.has(dto.id)) {
          stationMap.set(dto.id, {
            text: pickName(dto.enName, dto.cnName),
            value: price.id!,
            stationId: price.stationId ?? dto.id,
            weekDaysId: schedule.id ?? null
          })
        }
      })
      return stationMap
    })
    let ids = [...maps[0].keys()]
    for (let i = 1; i < maps.length; i++) {
      const current = new Set(maps[i].keys())
      ids = ids.filter((id) => current.has(id))
    }
    return ids.map((id) => maps[0].get(id)!).filter(Boolean)
  }

  function openLinePicker(lineIndex: number) {
    const options = lineOptions.value.filter((item) => item.visible !== false)
    if (!options.length) {
      uni.showToast({ title: t('schoolBus.noApplyLines'), icon: 'none' })
      return
    }
    uni.showActionSheet({
      itemList: options.map((item) => item.text),
      success: (res) => {
        const selected = options[res.tapIndex]
        if (!selected) {
          return
        }
        const line = ordeLineList[lineIndex]
        resetDownstream(line, 'lineId')
        line.lineId = selected.id
        line.lineName = selected.text
        void refreshPrice()
      }
    })
  }

  function openFrequencyPicker(lineIndex: number) {
    const line = ordeLineList[lineIndex]
    if (!line.lineId) {
      uni.showToast({ title: t('schoolBus.selectLineFirst'), icon: 'none' })
      return
    }
    const options = [
      { text: t('schoolBus.everyday'), value: '0' },
      { text: t('schoolBus.weekly'), value: '1' },
      { text: t('schoolBus.singleDay'), value: '2' }
    ]
    uni.showActionSheet({
      itemList: options.map((item) => item.text),
      success: (res) => {
        const selected = options[res.tapIndex]
        if (!selected) {
          return
        }
        resetDownstream(line, 'lineType')
        line.lineType = selected.value
        line.lineTypeName = selected.text
        line.ridingWeekDay = getDefaultRidingWeekDays(selected.value).join(',')
        void refreshPrice()
      }
    })
  }

  function openWeekPicker(lineIndex: number) {
    const line = ordeLineList[lineIndex]
    if (line.lineType !== '2') {
      return
    }
    const options = [
      { value: 'Mon', text: t('schoolBus.weekMon') },
      { value: 'Fri', text: t('schoolBus.weekFri') }
    ]
    uni.showActionSheet({
      itemList: options.map((item) => item.text),
      success: (res) => {
        line.ridingWeekDay = options[res.tapIndex]?.value || ''
        line.stationPriceId = null
        line.stationId = null
        line.stationName = ''
        line.weekDaysId = null
        void refreshPrice()
      }
    })
  }

  async function openStationPicker(lineIndex: number) {
    const line = ordeLineList[lineIndex]
    if (!line.lineId || !line.lineType || !line.ridingWeekDay) {
      uni.showToast({ title: t('schoolBus.fillFormHint'), icon: 'none' })
      return
    }
    uni.showLoading({ title: '...' })
    try {
      const schedules = await loadWeekSchedules(line.lineId)
      const stations = resolveStationList(schedules, line.ridingWeekDay, line.lineType)
      if (!stations.length) {
        uni.showToast({ title: t('schoolBus.noStations'), icon: 'none' })
        return
      }
      uni.showActionSheet({
        itemList: stations.map((item) => item.text),
        success: (res) => {
          const selected = stations[res.tapIndex]
          if (!selected) {
            return
          }
          line.stationPriceId = selected.value
          line.stationId = selected.stationId
          line.stationName = selected.text
          line.weekDaysId = selected.weekDaysId
          void refreshPrice()
        }
      })
    } finally {
      uni.hideLoading()
    }
  }

  function openPickupMethodPicker() {
    if (!pickupMethods.value.length) {
      return
    }
    uni.showActionSheet({
      itemList: pickupMethodLabels.value,
      success: (res) => {
        pickupMethodIndex.value = res.tapIndex
      }
    })
  }

  /** 本地 tempPath 上传为远端 URL；已是 http 则直接返回 */
  async function uploadSignatureRemote(): Promise<string> {
    const localPath = protocolSectionRef.value?.getValueForSubmit() || signImageUrl.value
    if (!localPath) {
      throw new Error(t('schoolBus.signatureRequired'))
    }
    if (/^https?:\/\//i.test(localPath)) {
      return localPath
    }
    const url = await schoolBusApi.uploadFile.post(localPath, 'school_bus_sign')
    if (!url) {
      throw new Error(t('schoolBus.uploadFailed'))
    }
    signImageUrl.value = url
    return url
  }

  async function refreshPrice() {
    const lines = buildSubmitOrderLines([...ordeLineList]).map((item) => ({
      lineId: Number(item.lineId),
      stationPriceId: Number(item.stationPriceId),
      stationId: Number(item.stationId),
      studentLineType: Number(item.studentLineType)
    }))
    if (!lines.length) {
      amountDue.value = null
      return
    }
    const response = await schoolBusApi.lineStationPrice.post(lines)
    amountDue.value = response.code === 0 ? response.data : 0
  }

  async function refreshCanApply() {
    if (props.formType === 'edit') {
      canApply.value = true
      return
    }
    if (!section.value || isaSchoolId.value == null || !admissionNo.value) {
      canApply.value = false
      return
    }
    const existResponse = await schoolBusApi.studentOrderExist.get({
      schoolId: isaSchoolId.value,
      sectionId: section.value.id,
      admissionNo: admissionNo.value
    })
    orderExist.value = existResponse.code === 0 ? existResponse.data : false
    const intentEndDate = section.value.intentEndDate
    if (intentEndDate) {
      const intentEndMs = new Date(intentEndDate).getTime() + 24 * 60 * 60 * 1000
      isInPeriod.value = Date.now() < intentEndMs
    } else {
      isInPeriod.value = true
    }
    canApply.value = !orderExist.value && isInPeriod.value
  }

  async function populateFromOrder(orderId: string | number) {
    const detailResponse = await schoolBusApi.orderDetail.get(orderId)
    if (detailResponse.code !== 0 || !detailResponse.data) {
      throw new Error(detailResponse.message || t('schoolBus.noOrder'))
    }
    const detail = detailResponse.data
    const groups = groupApiOrderLinesByMergeKey(detail.orderLines || [])
    Object.assign(ordeLineList[0], emptyLine('1', true))
    Object.assign(ordeLineList[1], emptyLine('2', false))

    for (let index = 0; index < Math.min(groups.length, 2); index++) {
      const group = groups[index]
      const item = group[0]
      const mergedWeek = mergeRidingWeekDays(group)
      const schedules = item.lineId != null ? await loadWeekSchedules(item.lineId) : []
      const stations = resolveStationList(schedules, mergedWeek, String(item.studentLineType ?? ''))
      let matched = stations.find(
        (station) => String(station.value) === String(item.stationPriceId)
      )
      if (!matched && item.stationId != null) {
        matched = stations.find((station) => String(station.stationId) === String(item.stationId))
      }
      Object.assign(ordeLineList[index], {
        id: String(index + 1),
        canShow: true,
        lineId: item.lineId ?? null,
        lineName: pickName(item.lineEnName, item.lineCnName),
        lineType: item.studentLineType != null ? String(item.studentLineType) : null,
        lineTypeName: frequencyLabel(item.studentLineType),
        weekDaysId: matched?.weekDaysId ?? item.weekdaysId ?? null,
        stationPriceId: matched?.value ?? item.stationPriceId ?? null,
        stationId: matched?.stationId ?? item.stationId ?? null,
        stationName: matched?.text || pickName(item.stationEnName, item.stationCnName),
        ridingWeekDay: mergedWeek
      })
    }

    const pickup = detail.pickupMethod
    const pickupIndex = pickupMethods.value.findIndex(
      (item) => String(item.value) === String(pickup)
    )
    pickupMethodIndex.value = pickupIndex
    if (detail.parentInfos?.length) {
      parents.value = detail.parentInfos.map((item) => ({
        pickupRelationships: item.pickupRelationships || '',
        pickupPhone: item.pickupPhone || '',
        pickupImageUrl: item.pickupImageUrl || ''
      }))
    }
    amountDue.value =
      detail.amountDue != null && detail.amountDue !== '' ? Number(detail.amountDue) : null
    if (detail.signImageUrl) {
      signImageUrl.value = detail.signImageUrl
    }
  }

  async function handleSubmit() {
    if (!canSubmit.value || !section.value || isaSchoolId.value == null) {
      uni.showToast({ title: t('schoolBus.fillFormHint'), icon: 'none' })
      return
    }
    submitting.value = true
    try {
      let remoteSignUrl = signImageUrl.value
      const needSignValue = protocolInfo.value?.needSign || props.formType === 'edit'
      if (needSignValue) {
        if (!signImageUrl.value || !/^https?:\/\//i.test(signImageUrl.value)) {
          remoteSignUrl = await uploadSignatureRemote()
        }
      }
      const sectionId = props.sectionId || section.value.id
      const orderLines = buildSubmitOrderLines([...ordeLineList])
      const parentInfos = isGuardianPickup.value ? parents.value.map((item) => ({ ...item })) : []

      if (props.formType === 'edit') {
        if (!props.orderId) {
          throw new Error(t('schoolBus.noOrder'))
        }
        const response = await schoolBusApi.editOrder.post({
          id: props.orderId,
          schoolId: isaSchoolId.value,
          admissionNo: admissionNo.value,
          sectionId,
          pickupMethod: selectedPickupValue.value,
          signImageUrl: remoteSignUrl,
          amountDue: amountDue.value ?? undefined,
          orderLines,
          parentInfos
        })
        if (response.code !== 0 || !response.data) {
          throw new Error(response.message || t('schoolBus.editError'))
        }
        uni.showToast({ title: t('schoolBus.editSuccess'), icon: 'success' })
        emit('submitted', {
          orderId: props.orderId,
          sectionId,
          externId: externId.value
        })
        setTimeout(() => uni.navigateBack(), 800)
        return
      }

      const response = await schoolBusApi.submitApply.post({
        schoolId: isaSchoolId.value,
        admissionNo: admissionNo.value,
        sectionId,
        pickupMethod: selectedPickupValue.value!,
        signImageUrl: remoteSignUrl,
        amountDue: amountDue.value,
        orderLines,
        parentInfos
      })
      if (response.code !== 0 || !response.data?.success) {
        throw new Error(response.message || t('schoolBus.submitError'))
      }
      const orderId = await resolveSubmitOrderId(response.data)
      emit('submitted', {
        orderId,
        sectionId,
        externId: externId.value
      })
      authNavigate({
        url: '/pages/student/schoolBus/registration_result',
        requireAuth: true,
        method: 'redirectTo',
        query: {
          orderId: orderId != null ? String(orderId) : undefined,
          sectionId: sectionId != null ? String(sectionId) : undefined,
          schoolId: externId.value || undefined
        }
      })
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : props.formType === 'edit'
            ? t('schoolBus.editError')
            : t('schoolBus.submitError')
      uni.showToast({ title: message, icon: 'none' })
    } finally {
      submitting.value = false
    }
  }

  function goApplicationHistory() {
    emit('toHistory')
  }

  async function resolveSubmitOrderId(submitResult: {
    orderId?: string | number
  }): Promise<string | number | undefined> {
    if (submitResult.orderId != null && String(submitResult.orderId) !== '') {
      return submitResult.orderId
    }
    if (!admissionNo.value) {
      return undefined
    }
    const listResponse = await schoolBusApi.studentOrderList.get({
      admissionNo: admissionNo.value
    })
    if (listResponse.code !== 0 || !listResponse.data.length) {
      return undefined
    }
    return listResponse.data[0]?.id
  }

  function initPickupMethods() {
    pickupMethods.value = [
      { value: '1', cnLabel: t('schoolBus.selfPickup'), enLabel: t('schoolBus.selfPickup') },
      {
        value: '2',
        cnLabel: t('schoolBus.guardianPickup'),
        enLabel: t('schoolBus.guardianPickup')
      }
    ]
  }

  async function loadForm() {
    loading.value = true
    error.value = ''
    missingStudent.value = false
    try {
      let student = currentStudent.value
      if (!student) {
        await fetchStudents().catch(() => undefined)
        student = currentStudent.value
      }
      const query = resolveStudent(student)
      if (!query) {
        missingStudent.value = true
        return
      }
      externId.value = props.schoolId || query.externId
      admissionNo.value = query.admissionNo

      const schoolIdResponse = await schoolBusApi.schoolId.get({ externId: externId.value })
      isaSchoolId.value = schoolIdResponse.code === 0 ? schoolIdResponse.data : null

      const sectionResponse = await schoolBusApi.latestSection.get({ externId: externId.value })
      if (sectionResponse.code !== 0) {
        throw new Error(sectionResponse.message || t('schoolBus.loadError'))
      }
      section.value = sectionResponse.data

      initPickupMethods()
      const protocolResponse = await schoolBusApi.protocolList.get({
        module: '1',
        protocolType: '1',
        externId: externId.value
      })
      protocolInfo.value = protocolResponse.code === 0 ? protocolResponse.data : null

      const activeSectionId = props.sectionId || section.value?.id
      if (!activeSectionId) {
        lineOptions.value = []
        return
      }
      const lineResponse = await schoolBusApi.latestLineList.get({
        externId: externId.value,
        sectionId: activeSectionId,
        admissonNo: admissionNo.value
      })
      if (lineResponse.code !== 0) {
        throw new Error(lineResponse.message || t('schoolBus.loadError'))
      }
      lineOptions.value = (lineResponse.data as SchoolBusLineRaw[])
        .filter((item) => item.visible !== false)
        .map((item) => ({
          id: item.id,
          text: pickName(item.enName, item.cnName),
          visible: item.visible
        }))

      if (props.formType === 'edit' && props.orderId) {
        await populateFromOrder(props.orderId)
        canApply.value = true
      } else {
        await refreshCanApply()
      }
    } catch (loadError) {
      error.value = loadError instanceof Error ? loadError.message : t('schoolBus.loadError')
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  watch(
    () => [props.orderId, props.formType, props.sectionId],
    () => {
      void loadForm()
    },
    { immediate: true }
  )

  return {
    t,
    loading,
    initialized,
    error,
    missingStudent,
    emptyListImageUrl,
    viewApplicationHistoryLabel,
    estimatedTotalLabel,
    canApply,
    orderExist,
    applyBlockedHint,
    visibleLineDrafts,
    pickupMethodDisplay,
    pickupMethodIndex,
    isGuardianPickup,
    parents,
    protocolInfo,
    showProtocolSection,
    needSign,
    signatureCanvasId,
    signImageUrl,
    agreedToTerms,
    showFooter,
    amountDue,
    hasFilledLine,
    canSubmit,
    submitting,
    formatLineWeekDisplay,
    frequencyHint,
    openLinePicker,
    openFrequencyPicker,
    openWeekPicker,
    openStationPicker,
    removeSecondLine,
    openPickupMethodPicker,
    addParent,
    updateParent,
    removeParent,
    handleSubmit,
    goApplicationHistory,
    loadForm
  }
}

/**
 * 活动报名下单页业务编排：加载、表单校验、免费/付费提交与 loadSeq 竞态防护。
 * 消费者：pages/activity/order.vue
 */
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { activityApi } from '@/api'
import { useAuth } from '@/composables/use-auth'
import { usePageEnter } from '@/composables/use-page-enter'
import { useUserStore } from '@/stores/modules/user'
import type {
  ActivityCreateTicketPayload,
  ActivityDetailRaw,
  ActivityHistoryStudent,
  ActivityOrderFormState,
  ActivityOrderTicketRaw,
  ActivityQuestionnaireCollectionDTO,
  ActivityQuestionnaireRaw,
  ActivitySignUpResultInfo,
  ActivityWxPrepayParams
} from '@/types/modules/activity'
import { authNavigateBack, authReLaunch } from '@/utils/auth-router'
import { pickLocalized } from '@/utils/modules/locale-text'
import type { ComponentPublicInstance } from 'vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface QuestionnaireRendererExpose {
  validate: () => boolean
  getValueForBackend: () => ActivityQuestionnaireCollectionDTO | null
}

const PHONE_PATTERN = /^1\d{10}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OPENID_STORAGE_KEY = 'cm_openid'
/** Backend createTicket reason; legacy client hardcoded 「拜访」 (picker UI commented out). */
const DEFAULT_TICKET_REASON = '拜访'

function shouldNeedStudentInfo(questions: ActivityQuestionnaireRaw | null): boolean {
  const needStudentInfo = questions?.activityQuestionnaireDTO?.needStudentInfo
  return needStudentInfo === true || Number(needStudentInfo) === 1 || needStudentInfo === '1'
}

function resolveWxPayParams(prepay: ActivityWxPrepayParams | null): ActivityWxPrepayParams | null {
  if (!prepay) {
    return null
  }
  if (prepay.timeStamp && prepay.nonceStr && prepay.package && prepay.paySign) {
    return prepay
  }
  const nested = prepay as ActivityWxPrepayParams & { data?: ActivityWxPrepayParams }
  if (nested.data?.timeStamp) {
    return nested.data
  }
  return prepay
}

function requestActivityWxPayment(prepay: ActivityWxPrepayParams): Promise<boolean> {
  const params = resolveWxPayParams(prepay)
  if (!params?.timeStamp || !params.nonceStr || !params.package || !params.paySign) {
    return Promise.resolve(false)
  }

  return new Promise((resolve) => {
    uni.requestPayment({
      provider: 'wxpay',
      timeStamp: String(params.timeStamp),
      nonceStr: String(params.nonceStr),
      package: String(params.package),
      signType: params.signType || 'MD5',
      paySign: String(params.paySign),
      success: () => resolve(true),
      fail: () => resolve(false)
    })
  })
}

function formatActivityDateRange(activity: ActivityDetailRaw | null): string {
  if (!activity) {
    return ''
  }
  const startRaw = String(activity.activityStartTime || '').replace('T', ' ')
  const endRaw = String(activity.activityEndTime || '').replace('T', ' ')
  const startDate = startRaw.slice(0, 10)
  const endDate = endRaw.slice(0, 10)
  const startTime = startRaw.slice(11, 16)
  const endTime = endRaw.slice(11, 16)
  if (endDate && endDate !== startDate) {
    return `${startDate} ${startTime} - ${endDate} ${endTime}`.trim()
  }
  return `${startDate} ${startTime} - ${endTime}`.trim()
}

function formatAmount(value: number | string | undefined, freeLabel: string): string {
  const amount = Number(value || 0)
  if (Number.isNaN(amount) || amount === 0) {
    return freeLabel
  }
  return amount.toFixed(2)
}

function normalizeCreatedTicket(
  data: ActivityOrderTicketRaw | string | number | null,
  payload: ActivityCreateTicketPayload
): ActivityOrderTicketRaw | null {
  if (data === null || data === undefined) {
    return null
  }
  if (typeof data === 'string' || typeof data === 'number') {
    const id = String(data)
    return {
      id,
      orderNo: id,
      order_id: id,
      person: payload.peopleCount,
      ticket_price: payload.ticketPrice,
      paid: 0
    }
  }
  const orderNo = data.orderNo || ''
  const id = data.id || data.ticketId || data.order_id || orderNo || undefined
  return {
    ...data,
    id,
    orderNo,
    order_id: id,
    person: Number(data.peopleCount || data.person || payload.peopleCount),
    ticket_price: Number(data.ticketPrice || data.ticket_price || payload.ticketPrice),
    paid: data.paid
  }
}

function getTicketPaymentId(ticket: ActivityOrderTicketRaw | null): string | number | null {
  if (!ticket) {
    return null
  }
  return ticket.id || ticket.orderNo || ticket.order_id || null
}

function isTicketPaid(ticket: ActivityOrderTicketRaw): boolean {
  const paid = ticket.paid
  return paid === true || String(paid).toLowerCase() === 'true' || Number(paid) === 1
}

function isFreeActivity(activity: ActivityDetailRaw | null): boolean {
  if (!activity) {
    return false
  }
  // 对齐旧版：仅 ticket_price == 0 走免费确认；checkinMethod=0 是自助签到方式，不是免费
  return Number(activity.ticketPrice || 0) === 0
}

function shouldShowQuestionnaire(questions: ActivityQuestionnaireRaw | null): boolean {
  if (!questions) {
    return false
  }
  return (
    shouldNeedStudentInfo(questions) ||
    (questions.templateDynamicFormCollectionDTO?.fields?.length ?? 0) > 0
  )
}

function resolveAnnualMeeting(activity: ActivityDetailRaw | null): boolean {
  if (!activity) {
    return false
  }
  return (
    activity.isAnnualMeeting === true ||
    Number(activity.isAnnualMeeting) === 1 ||
    activity.is_annual_meeting?.type === 0
  )
}

export function useActivityOrder() {
  const { t, locale } = useI18n()
  const { isLoggedIn, restoreSession } = useAuth()
  const userStore = useUserStore()

  let pageInitialized = false
  let pageActive = true
  let loadSeq = 0

  const activityId = ref('')
  const ticketsNum = ref(1)
  const activity = ref<ActivityDetailRaw | null>(null)
  const latestTicket = ref<ActivityOrderTicketRaw | null>(null)
  const hasTicket = computed(() => Boolean(latestTicket.value))
  const questions = ref<ActivityQuestionnaireRaw | null>(null)
  const historyStudents = ref<ActivityHistoryStudent[]>([])
  const formCardRef = ref<
    | (ComponentPublicInstance & {
        questionnaireRef: (ComponentPublicInstance & QuestionnaireRendererExpose) | null
      })
    | null
  >(null)
  const loading = ref(true)
  const submitting = ref(false)
  const error = ref('')

  const form = ref<ActivityOrderFormState>({
    activityId: '',
    parentId: '',
    name: '',
    phone: '',
    email: '',
    person: 1,
    openid: ''
  })

  const isAnnualMeeting = computed(() => resolveAnnualMeeting(activity.value))
  const unitPrice = computed(() => (activity.value ? Number(activity.value.ticketPrice || 0) : 0))
  const totalPrice = computed(() => unitPrice.value * form.value.person)

  const displayTitle = computed(() => {
    if (!activity.value) {
      return ''
    }
    return pickLocalized(
      locale.value,
      activity.value.activityCnName || activity.value.cnName,
      activity.value.activityEnName || activity.value.enName
    )
  })

  const displayLocation = computed(() => {
    if (!activity.value) {
      return ''
    }
    return pickLocalized(locale.value, activity.value.addressCn, activity.value.addressEn)
  })

  const displayDateRange = computed(() => formatActivityDateRange(activity.value))
  const displayUnitPrice = computed(() => formatAmount(unitPrice.value, t('activity.priceFree')))
  const displayTotalPrice = computed(() => formatAmount(totalPrice.value, t('activity.priceFree')))

  const isRegistrationCapacityFull = computed(() => {
    if (!activity.value) {
      return false
    }
    const raw = activity.value.registrationFullStatus ?? activity.value.registration_full_status
    return Number(raw) === 1
  })

  const shouldBlockFreeRepeat = computed(() => hasTicket.value && unitPrice.value === 0)

  const needsQuestionnaire = computed(() => shouldShowQuestionnaire(questions.value))

  const isSubmitDisabled = computed(
    () => shouldBlockFreeRepeat.value || isRegistrationCapacityFull.value
  )

  const submitButtonText = computed(() => {
    if (shouldBlockFreeRepeat.value) {
      return t('activity.orderAlreadyRegistered')
    }
    if (isRegistrationCapacityFull.value) {
      return t('activity.registrationQuotaFull')
    }
    return t('activity.confirmEnroll')
  })

  const fieldsDisabled = computed(() => Boolean(latestTicket.value))

  async function resolveOpenId(): Promise<string> {
    const cached = uni.getStorageSync(OPENID_STORAGE_KEY)
    if (typeof cached === 'string' && cached) {
      return cached
    }
    // #ifdef MP-WEIXIN
    const code = await new Promise<string>((resolve) => {
      uni.login({
        provider: 'weixin',
        success: (res) => resolve(res.code || ''),
        fail: () => resolve('')
      })
    })
    if (!code) {
      return ''
    }
    const response = await activityApi.openIdForPay.get(code)
    const openid = response.data?.openid || ''
    if (openid) {
      uni.setStorageSync(OPENID_STORAGE_KEY, openid)
    }
    return openid
    // #endif

    // #ifndef MP-WEIXIN
    return ''
    // #endif
  }

  async function loadPage() {
    if (!activityId.value) {
      error.value = t('activity.detailMissingId')
      loading.value = false
      return
    }
    if (!isLoggedIn.value) {
      error.value = t('publicGate.authRequiredTitle')
      loading.value = false
      return
    }

    const seq = ++loadSeq
    loading.value = true
    error.value = ''
    try {
      const parentId = String(userStore.profile?.id || '')
      const phone = userStore.profile?.phone_number || userStore.profile?.phone || ''
      const [detailResponse, ticketsResponse, openid] = await Promise.all([
        activityApi.detail.get(activityId.value),
        parentId
          ? activityApi.tickets.get({
              parent_id: parentId,
              activity_id: activityId.value
            })
          : Promise.resolve({ code: 0, message: 'ok', data: [] as ActivityOrderTicketRaw[] }),
        resolveOpenId()
      ])

      if (seq !== loadSeq) {
        return
      }

      if (detailResponse.code !== 0 || !detailResponse.data) {
        throw new Error(detailResponse.message || t('activity.orderLoadError'))
      }

      activity.value = detailResponse.data
      const ticketList =
        ticketsResponse.code === 0 && Array.isArray(ticketsResponse.data)
          ? ticketsResponse.data
          : []
      const ticket = ticketList.length > 0 ? ticketList[0] : null
      latestTicket.value = ticket

      form.value = {
        activityId: activityId.value,
        parentId,
        name: ticket?.name || '',
        phone: ticket?.phone || phone,
        email: ticket?.email || '',
        person: ticketsNum.value > 0 ? ticketsNum.value : 1,
        openid
      }

      const externId = userStore.currentStudent?.school?.extern_id || ''
      const [questionnaireResponse, studentsResponse] = await Promise.all([
        activityApi.questionnaire.get({
          activity_id: activityId.value,
          externId
        }),
        parentId
          ? activityApi.historyStudentByParent.get(parentId)
          : Promise.resolve({ code: 0, message: 'ok', data: [] as ActivityHistoryStudent[] })
      ])
      if (seq !== loadSeq) {
        return
      }
      questions.value = questionnaireResponse.code === 0 ? questionnaireResponse.data : null
      historyStudents.value =
        studentsResponse.code === 0 && Array.isArray(studentsResponse.data)
          ? studentsResponse.data
          : []
      pageInitialized = true
    } catch (loadError) {
      if (seq !== loadSeq) {
        return
      }
      activity.value = null
      error.value = loadError instanceof Error ? loadError.message : t('activity.orderLoadError')
    } finally {
      if (seq === loadSeq) {
        loading.value = false
      }
    }
  }

  function initialize(query?: Record<string, string | undefined>) {
    activityId.value = typeof query?.id === 'string' ? query.id : ''
    const parsedTickets = Number(query?.ticketsNum)
    ticketsNum.value = Number.isFinite(parsedTickets) && parsedTickets > 0 ? parsedTickets : 1
    pageInitialized = false
    return loadPage()
  }

  async function refreshPageOnShow() {
    if (!activityId.value || !isLoggedIn.value) {
      return
    }
    if (!pageInitialized || !activity.value) {
      await loadPage()
      if (!pageActive) {
        return
      }
      pageInitialized = Boolean(activity.value)
      return
    }
    const parentId = String(userStore.profile?.id || '')
    if (!parentId) {
      return
    }
    const seq = ++loadSeq
    try {
      const [ticketsResponse, openid] = await Promise.all([
        activityApi.tickets.get({
          parent_id: parentId,
          activity_id: activityId.value
        }),
        resolveOpenId()
      ])
      if (seq !== loadSeq) {
        return
      }
      if (openid) {
        form.value.openid = openid
      }
      const ticketList =
        ticketsResponse.code === 0 && Array.isArray(ticketsResponse.data)
          ? ticketsResponse.data
          : []
      const ticket = ticketList.length > 0 ? ticketList[0] : null
      latestTicket.value = ticket
      if (ticket) {
        form.value.name = ticket.name || form.value.name
        form.value.phone = ticket.phone || form.value.phone
        form.value.email = ticket.email || form.value.email
      }
    } catch {
      // 回显刷新失败不阻断已加载表单
    }
  }

  function decreasePerson() {
    if (fieldsDisabled.value || form.value.person <= 1) {
      return
    }
    form.value.person -= 1
  }

  function increasePerson() {
    if (fieldsDisabled.value) {
      return
    }
    form.value.person += 1
  }

  function handleBack() {
    authNavigateBack()
  }

  function validateForm(): string {
    const name = form.value.name.trim()
    if (!name) {
      return t('activity.participantRequired')
    }
    if (name.length < 2 || name.length > 40) {
      return t('activity.participantLength')
    }

    if (isAnnualMeeting.value) {
      const email = form.value.email.trim()
      if (!email) {
        return t('activity.emailRequired')
      }
      if (!EMAIL_PATTERN.test(email)) {
        return t('activity.emailInvalid')
      }
      return ''
    }

    const phone = form.value.phone.trim()
    if (!phone) {
      return t('activity.phoneRequired')
    }
    if (!PHONE_PATTERN.test(phone)) {
      return t('activity.phoneInvalid')
    }

    const email = form.value.email.trim()
    if (email && !EMAIL_PATTERN.test(email)) {
      return t('activity.emailInvalid')
    }
    return ''
  }

  function buildCreatePayload(
    questionnaireCollectionDTO?: ActivityQuestionnaireCollectionDTO | null
  ): ActivityCreateTicketPayload {
    const currentActivity = activity.value
    const activityName =
      currentActivity?.orderDisplayName ||
      currentActivity?.activityCnName ||
      currentActivity?.cnName ||
      currentActivity?.activityEnName ||
      currentActivity?.enName ||
      ''

    return {
      activityId: Number(form.value.activityId) || 0,
      activityName,
      email: form.value.email.trim(),
      name: form.value.name.trim().replace(/'/g, ''),
      openid: form.value.openid || '',
      paidAmount: 0,
      parentId: Number(form.value.parentId) || 0,
      peopleCount: form.value.person,
      phone: form.value.phone.trim(),
      reason: DEFAULT_TICKET_REASON,
      registerTime: new Date().toISOString(),
      ticketPrice: unitPrice.value,
      questionnaireCollectionDTO: questionnaireCollectionDTO || null
    }
  }

  function buildSignUpResultInfo(): ActivitySignUpResultInfo {
    const currentActivity = activity.value
    return {
      activity_id: form.value.activityId,
      en_name: currentActivity?.activityEnName || currentActivity?.enName || '',
      cn_name: currentActivity?.activityCnName || currentActivity?.cnName || '',
      person: form.value.person
    }
  }

  function navigateToSignUpResults() {
    if (!pageActive) {
      return
    }
    const info = encodeURIComponent(JSON.stringify(buildSignUpResultInfo()))
    const target = `/pages/activity/sign-up-results?info=${info}`
    // 对齐旧版 goNext：成功 toast 后再 reLaunch 结果页
    uni.showToast({
      title: t('activity.orderSuccess'),
      icon: 'success',
      mask: true,
      duration: 1500,
      complete: () => {
        if (pageActive) {
          authReLaunch(target, true)
        }
      }
    })
  }

  function validateQuestionnaire(): boolean {
    if (!needsQuestionnaire.value) {
      return true
    }
    const renderer = formCardRef.value?.questionnaireRef
    if (!renderer || !renderer.validate()) {
      uni.showToast({ title: t('activity.orderQuestionnairePending'), icon: 'none' })
      return false
    }
    return true
  }

  async function submitFreeTicket(createdTicket: ActivityOrderTicketRaw) {
    if (isTicketPaid(createdTicket)) {
      navigateToSignUpResults()
      return
    }

    const ticketId = getTicketPaymentId(createdTicket)
    if (!ticketId) {
      if (!pageActive) {
        return
      }
      uni.showToast({ title: t('activity.orderFailed'), icon: 'none' })
      return
    }

    const confirmResponse = await activityApi.confirmFreeTicket.post(ticketId)
    if (!pageActive) {
      return
    }
    const result = confirmResponse.data
    if (
      confirmResponse.code === 0 &&
      result &&
      (result.success === true || result.err_msg === 'OK')
    ) {
      navigateToSignUpResults()
      return
    }
    uni.showToast({
      title: confirmResponse.message || t('activity.orderFailed'),
      icon: 'none'
    })
  }

  async function submitPaidTicket(createdTicket: ActivityOrderTicketRaw) {
    if (isTicketPaid(createdTicket)) {
      navigateToSignUpResults()
      return
    }

    if (!form.value.openid) {
      if (!pageActive) {
        return
      }
      uni.showToast({ title: t('activity.openidRequired'), icon: 'none' })
      return
    }

    // 对齐旧版 payTicket：payment/create 的 order_id 用 ticket.id，不是展示用 orderNo
    const orderId = createdTicket.id || createdTicket.order_id || createdTicket.orderNo
    if (!orderId) {
      if (!pageActive) {
        return
      }
      uni.showToast({ title: t('activity.orderFailed'), icon: 'none' })
      return
    }

    const currentActivity = activity.value
    const paymentResponse = await activityApi.createPayment.post({
      order_id: orderId,
      openid: form.value.openid,
      order_body:
        currentActivity?.orderDisplayName ||
        currentActivity?.activityCnName ||
        currentActivity?.cnName ||
        currentActivity?.activityEnName ||
        currentActivity?.enName ||
        '',
      fee: Math.round(totalPrice.value * 100),
      app_label: 'ticket'
    })

    if (!pageActive) {
      return
    }

    const prepay = paymentResponse.data
    if (paymentResponse.code !== 0 || !prepay) {
      uni.showToast({
        title: paymentResponse.message || t('activity.unableToPay'),
        icon: 'none'
      })
      return
    }

    const paid = await requestActivityWxPayment(prepay)
    if (!pageActive) {
      return
    }
    if (paid) {
      navigateToSignUpResults()
      return
    }
    uni.showToast({ title: t('activity.cancelPayment'), icon: 'none' })
  }

  async function handleSubmit() {
    if (shouldBlockFreeRepeat.value || isRegistrationCapacityFull.value) {
      if (isRegistrationCapacityFull.value) {
        uni.showToast({ title: t('activity.registrationQuotaFull'), icon: 'none' })
      }
      return
    }
    if (
      needsQuestionnaire.value &&
      shouldNeedStudentInfo(questions.value) &&
      !form.value.parentId
    ) {
      uni.showToast({ title: t('activity.orderQuestionnairePending'), icon: 'none' })
      return
    }
    if (!validateQuestionnaire()) {
      return
    }
    if (submitting.value) {
      return
    }

    const validationMessage = validateForm()
    if (validationMessage) {
      uni.showToast({ title: validationMessage, icon: 'none' })
      return
    }

    if (isAnnualMeeting.value) {
      const emailCheck = await activityApi.checkAnnualMeetingEmail.post({
        activity_id: form.value.activityId,
        ticket_email: form.value.email.trim()
      })
      if (!pageActive) {
        return
      }
      const isValid =
        emailCheck.code === 0 &&
        (emailCheck.data?.err_msg === 'True' || emailCheck.data?.err_msg === 'true')
      if (!isValid) {
        uni.showToast({ title: t('activity.annualEmailInvalid'), icon: 'none' })
        return
      }
    }

    submitting.value = true
    uni.showLoading({ title: t('activity.orderSubmitting'), mask: true })
    try {
      const questionnaireCollectionDTO = needsQuestionnaire.value
        ? formCardRef.value?.questionnaireRef?.getValueForBackend() || null
        : null
      const payload = buildCreatePayload(questionnaireCollectionDTO)
      const createResponse = await activityApi.createTicket.post(payload)
      if (!pageActive) {
        return
      }
      if (createResponse.code !== 0 || createResponse.data == null) {
        throw new Error(createResponse.message || t('activity.orderFailed'))
      }
      const createdTicket = normalizeCreatedTicket(createResponse.data, payload)
      if (!createdTicket) {
        throw new Error(t('activity.orderFailed'))
      }
      latestTicket.value = createdTicket
      if (isFreeActivity(activity.value)) {
        await submitFreeTicket(createdTicket)
        return
      }
      await submitPaidTicket(createdTicket)
    } catch (submitError) {
      if (!pageActive) {
        return
      }
      uni.showToast({
        title: submitError instanceof Error ? submitError.message : t('activity.orderFailed'),
        icon: 'none'
      })
    } finally {
      if (pageActive) {
        uni.hideLoading()
        submitting.value = false
      }
    }
  }

  const contentReady = computed(() => Boolean(activity.value) && !loading.value)
  const { pageEnterClass } = usePageEnter('slide-right', contentReady)

  onLoad((query) => {
    void initialize(query as Record<string, string | undefined>)
  })

  onUnload(() => {
    pageActive = false
    loadSeq += 1
  })

  onShow(() => {
    uni.setNavigationBarTitle({ title: t('nav.activityOrderTitle') })
    void (async () => {
      await restoreSession().catch(() => undefined)
      await refreshPageOnShow()
    })()
  })

  return {
    activity,
    loading,
    error,
    form,
    questions,
    historyStudents,
    formCardRef,
    submitting,
    pageEnterClass,
    displayTitle,
    displayDateRange,
    displayLocation,
    displayUnitPrice,
    displayTotalPrice,
    unitPrice,
    totalPrice,
    isAnnualMeeting,
    needsQuestionnaire,
    fieldsDisabled,
    isSubmitDisabled,
    submitButtonText,
    loadPage,
    handleBack,
    decreasePerson,
    increasePerson,
    handleSubmit
  }
}

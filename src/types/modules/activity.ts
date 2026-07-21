export type ActivityStatusBadge = 'registering' | 'ongoing' | 'ended' | ''

export interface ActivityListItem {
  id: string | number
  activityCnName?: string
  activityEnName?: string
  activityStartTime?: string
  activityEndTime?: string
  addressCn?: string
  addressEn?: string
  imageUrl?: string
  status?: number | string
  miniProgramStatusCn?: string
  miniProgramStatusEn?: string
  mini_program_status_cn?: string
  mini_program_status_en?: string
}

export interface ActivitySchoolOption {
  id: string
  externId?: string
  extern_id?: string
  schoolId?: string | number
  cnName?: string
  enName?: string
  cn_name?: string
  en_name?: string
  name?: string
}

export interface ActivityListQuery {
  mobile?: string
  current?: number
  size?: number
  schoolId?: string[]
  status?: number[]
  publishMonth?: string
  /** 0=免费活动，1=付费活动 */
  priceType?: number
}

export interface ActivityListPageResult {
  size: number
  total: number
  current: number
  data: ActivityListItem[]
}

export interface ActivityFilterState {
  campus: string[]
  state: number[]
  time: string[]
  price: number[]
}

export interface ActivityFilterOption {
  id: string | number
  name: string
}

export interface ActivityFilterGroup {
  key: keyof ActivityFilterState
  titleKey: string
  /** 对齐旧 SearchTap col：2=50%、3=33.3%、4=25% */
  col: 2 | 3 | 4
  options: ActivityFilterOption[]
}

export interface ActivityNoticeMailbox {
  cn_title?: string
  cn_name?: string
  cn_label?: string
  cn_content?: string
  cn_desc?: string
  cn_description?: string
  en_title?: string
  en_name?: string
  en_label?: string
  en_content?: string
  en_desc?: string
  en_description?: string
  title?: string
  name?: string
  content?: string
  description?: string
}

/** isaCommunity activityExternal 详情原始字段 */
export interface ActivityDetailRaw {
  id: string | number
  activityCnName?: string
  activityEnName?: string
  cnName?: string
  enName?: string
  activityStartTime?: string
  activityEndTime?: string
  addressCn?: string
  addressEn?: string
  imageUrl?: string
  introCn?: string
  introEn?: string
  detailCn?: string
  detailEn?: string
  tipsCn?: string
  tipsEn?: string
  ticketPrice?: number | string
  registrationStartTime?: string
  registrationEndTime?: string
  registrationLimit?: number | string
  registrationCount?: number | string
  registrationFullStatus?: number | string
  registration_full_status?: number | string
  notifyMailboxes?: ActivityNoticeMailbox[]
  orderDisplayName?: string
  checkinMethod?: number | string
  isAnnualMeeting?: boolean | number | string
  is_annual_meeting?: { type?: number }
}

export interface ActivityTicketOrderActivity {
  id?: string | number
  cn_name?: string
  en_name?: string
  start_date?: string
  start_time?: string
  end_time?: string
  cn_location?: string
  en_location?: string
  ticket_price?: number | string
  image?: string
}

/** 我的报名列表项：对齐旧 `getTickets` → `/activity/ticket/` */
export interface ActivityTicketOrderItem {
  id?: string | number
  outer_id?: string
  orderNo?: string
  order_id?: string | number
  paid?: boolean | number | string
  fee?: number | string
  paidAmount?: number | string
  person?: number
  peopleCount?: number
  activityId?: string | number
  activity_id?: string | number
  activity?: ActivityTicketOrderActivity
}

export interface ActivityOrderTicketRaw {
  id?: string | number
  orderNo?: string
  order_id?: string | number
  ticketId?: string | number
  name?: string
  phone?: string
  email?: string
  peopleCount?: number
  person?: number
  ticketPrice?: number | string
  ticket_price?: number | string
  paid?: boolean | number | string
  paidAmount?: number | string
  parentId?: string | number
  parent_id?: string | number
  activityId?: string | number
  activity_id?: string | number
}

export interface ActivityCreateTicketPayload {
  activityId: number
  activityName: string
  email: string
  name: string
  openid: string
  orderNo?: string
  paidAmount: number
  parentId: number
  peopleCount: number
  phone: string
  reason: string
  registerTime: string
  ticketPrice: number
  questionnaireCollectionDTO?: ActivityQuestionnaireCollectionDTO | null
}

export interface DynamicFormFieldProperty {
  key?: string
  value?: string
}

export interface DynamicFormFieldRaw {
  id?: number | string
  type?: string
  label?: string
  labelVisible?: boolean
  required?: boolean
  isHide?: number | string
  sort?: number | string
  properties?: DynamicFormFieldProperty[]
}

export interface ActivityQuestionnaireRaw {
  activityQuestionnaireDTO?: {
    id?: number | string
    needStudentInfo?: boolean | number | string
  }
  templateDynamicFormCollectionDTO?: {
    id?: number | string
    fields?: DynamicFormFieldRaw[]
  }
}

export interface ActivityQuestionnaireFieldPayload {
  id?: number
  isHide?: number
  templateFormFieldId: number
  value: string
}

export interface ActivityQuestionnaireCollectionDTO {
  questionnaireId: number
  studentSurveyId: number
  dynamicFormAddDTO: {
    templateFormId: number
    fields: ActivityQuestionnaireFieldPayload[]
  }
}

export interface ActivityHistoryStudent {
  id?: string | number
  name?: string
  studentName?: string
  student_name?: string
  cnName?: string
  cn_name?: string
  gender?: number
  birthday?: string
  birthDate?: string
  school?: string
  school_name?: string
  parentId?: string | number
  parent_id?: string | number
  questionnaireId?: string | number
  questionnaire_id?: string | number
}

export interface ActivityStudentSurveyPayload {
  id?: string | number
  name: string
  gender: number
  birthDate: string
  school: string
  parentId: number
  questionnaireId: number
  createTime?: string
  updateTime?: string
}

export interface ActivityFixedStudentInfoPayload {
  student_id: string | number
  name: string
  gender: number
  birthday: string
  school_name: string
}

export interface ActivityCreatePaymentPayload {
  order_id: string | number
  openid: string
  order_body: string
  fee: number
  app_label: string
}

export interface ActivityWxPrepayParams {
  prepay_id?: string
  timeStamp?: string
  nonceStr?: string
  package?: string
  signType?: string
  paySign?: string
}

export interface ActivityOrderFormState {
  activityId: string
  parentId: string
  name: string
  phone: string
  email: string
  person: number
  openid: string
}

export interface ActivityBlessingItem {
  id?: string | number
  content?: string
  avatar_url?: string
}

/** 提交节目祝福语成功后返回的祝福 ID */
export type ActivityBlessingSubmitResult = string | number

export interface ActivityProgramVoteTopic {
  id?: string | number
  cnName?: string
  enName?: string
  voteCount?: number | string
}

export interface ActivityProgramDetail {
  id?: string | number
  /** 新网关：0 未开始 / 1 进行中 / 2 已结束 */
  programStatus?: number | string
  /** 旧直连：1 未开始 / 2 进行中 / 3 已结束 */
  status?: number | string
  voting?: ActivityProgramVoteTopic[]
  rule?: {
    votePerAttemptCount?: number | string
  }
}

export interface ActivityProgramVotedTopic {
  voteId?: string | number
  id?: string | number
  codeId?: string | number
  topic?: {
    id?: string | number
  }
}

export interface ActivityProgramVotedInfo {
  voteTimes?: number | string
  votedCount?: number | string
  canVoteTimes?: number | string
  topics?: ActivityProgramVotedTopic[]
}

export interface ActivitySelfCheckinResult {
  cnTips?: string
  enTips?: string
  errMsg?: string
}

export interface ActivityFeedbackRecord {
  satisfactionRate?: number | string
  satisfaction_rate?: number | string
  content?: string
  comment?: string
}

export interface ActivityFeedbackCheckResult {
  is_already_feedback?: boolean | number
  isAlreadyFeedback?: boolean | number
  is_ended?: boolean | number
  need_feedback?: boolean | number
  activity_feedback?: ActivityFeedbackRecord
  activityFeedback?: ActivityFeedbackRecord
  isEnded?: boolean
}

export interface ActivityFeedbackSubmitPayload {
  activityId: number
  activityName: string
  content: string
  parentId: number
  phone: string
  satisfactionRate: number
  visible?: number
}

export interface ActivitySpecialAnswer {
  special_image?: string
}

export interface ActivityTicketsQuery {
  parent_id: string | number
  activity_id: string | number
}

export interface ActivityMyTicketsQuery {
  parent_id: string | number
  activity_id?: string | number
}

export interface ActivityQuestionnaireQuery {
  activity_id: string | number
  externId?: string
}

export interface ActivityAnnualMeetingEmailPayload {
  activity_id: string | number
  ticket_email: string
}

export interface ActivitySelfCheckinPayload {
  ticket_id: string | number
  parent_id: string | number
}

export interface ActivityBlessingListQuery {
  ticket_id: string | number
  program_id: string | number
}

export interface ActivityBlessingSubmitPayload {
  content: string
  parentId: number
  programId: number
  ticketId: number
  visible?: number
}

export interface ActivityProgramVotedQuery {
  program_id: string | number
  ticket_id: string | number
}

export interface ActivityProgramVoteQuery {
  program_id: string | number
  ticket_id: string | number
  topic_id: string | number
}

export interface ActivityFeedbackCheckQuery {
  activity_id: string | number
  parent_id: string | number
  phone_number?: string
}

export interface StaffScanQueryPayload {
  qrcode: string
  magic_no: string
}

export interface StaffScanCheckinPayload {
  qrcode: string
  person_count: number
  magic_no: string
}

export interface ActivitySpecialAnswerQuery {
  parent_id: string | number
  activity_id: string | number
}

/** 报名成功页路由 info 参数（JSON 字符串） */
export interface ActivitySignUpResultInfo {
  activity_id?: string | number
  activityId?: string | number
  en_name?: string
  enName?: string
  activityEnName?: string
  cn_name?: string
  cnName?: string
  activityCnName?: string
  person?: number
}

export interface ActivityNoticeItem {
  title: string
  content: string
}

/** 员工扫码核销：活动摘要（java staff-scan 返回 snake_case） */
export interface StaffScanTicketActivity {
  cn_name?: string
  en_name?: string
  start_date?: string
  start_time?: string
  end_time?: string
  cn_location?: string
  en_location?: string
  ticket_price?: number | string
  image?: string
}

export interface StaffScanFirstTicket {
  name?: string
  outer_id?: string
  phone?: string
}

export interface StaffScanTicket {
  activity?: StaffScanTicketActivity
  already_checkin_count?: number
  total_person?: number
  first_ticket?: StaffScanFirstTicket
  created_at?: string
}

export interface StaffScanCheckinResult {
  status?: string
}

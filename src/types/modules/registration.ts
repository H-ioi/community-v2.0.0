export type RegistrationStatus = 'pending' | 'confirmed' | 'cancelled' | 'checked_in'

export type RegistrationDisplayStatus =
  | 'cancelled'
  | 'ended'
  | 'not_time_to_enter'
  | 'checkin_not_open'
  | 'check_in_success'
  | 'no_checkin'
  | 'not_checked_in'

export const REGISTRATION_TAB = {
  /** 签到 Tab */
  CHECKIN: 1,
  /** 抽奖 Tab */
  LOTTERY: 2
} as const

export type RegistrationTab = (typeof REGISTRATION_TAB)[keyof typeof REGISTRATION_TAB]

export interface RegistrationListQuery {
  parentId?: string | number
  parent_id?: string | number
  activityId?: string | number
  activity_id?: string | number
  current?: number
  size?: number
}

export interface RegistrationDetailQuery {
  registrationId?: string | number
  id?: string | number
  activityId?: string | number
  activity_id?: string | number
  parentId?: string | number
  parent_id?: string | number
}

export interface RegistrationListItem {
  id?: string | number
  orderNo?: string
  ticketId?: string | number
  orderId?: string | number
  activityId?: string | number
  activity_id?: string | number
  activityName?: string
  activityEnName?: string
  activityImage?: string
  activityStartTime?: string
  activityEndTime?: string
  activityAddress?: string
  activityAddressEn?: string
  activityStatus?: number | string
  totalPrice?: number | string
  fee?: number | string
  ticketCount?: number | string
  totalPerson?: number | string
  peopleCount?: number | string
  hasLottery?: boolean | number
  lottery?: { has?: boolean }
  checkin?: boolean | number
  canCheckin?: boolean | number
  registerMethod?: number
  activity?: RegistrationDetailActivity
}

export interface RegistrationListPageResult {
  size: number
  total: number
  current: number
  data: RegistrationListItem[]
}

export interface RegistrationItem {
  id: string
  activityId: string
  activityTitle: string
  status: RegistrationStatus
  createdAt: string
}

export interface RegistrationLotteryWinItem {
  en_title?: string
  cn_title?: string
  enPrizeName?: string
  cnPrizeName?: string
}

export interface RegistrationLotteryCode {
  id?: string | number
  code?: string
  isShowCode?: boolean | number
  participateLottery?: boolean | number
  win_item?: RegistrationLotteryWinItem | null
}

export interface RegistrationTicketParticipant {
  ticketId?: string | number
  name?: string
  phone?: string
  email?: string
  orderNo?: string
  checkin?: boolean | number
}

export interface RegistrationDetailActivity {
  id?: string | number
  activityCnName?: string
  activityEnName?: string
  addressCn?: string
  addressEn?: string
  imageUrl?: string
  ticketPrice?: number | string
  activityStartTime?: string
  activityEndTime?: string
  activityStatus?: number | string
  status?: number | string
  can_checkin?: boolean | number
  canCheckin?: boolean | number
  is_annual_meeting?: boolean | number | { type?: number }
  isAnnualMeeting?: boolean | number
  checkinMethod?: number | string
  registerMethod?: number | string
  blessingProgramId?: string | number
  blessing_program_id?: string | number
}

export interface RegistrationDetailRaw {
  id?: string | number
  orderNo?: string
  registerTime?: string
  registerMethod?: number | string
  activityStatus?: number | string
  paidAmount?: number | string
  totalPerson?: number | string
  peopleCount?: number | string
  alreadyCheckinCount?: number | string
  checkin?: boolean | number
  cancelled?: boolean | number
  activityEndTime?: string
  activityStartTime?: string
  qrcode?: string
  activity?: RegistrationDetailActivity
  firstTicket?: RegistrationTicketParticipant
  codes?: RegistrationLotteryCode[]
  votes?: Array<number | string | { programId?: number; program_id?: number; id?: number }>
  votingProgramId?: string | number
  voting_program_id?: string | number
  blessingProgramId?: string | number
  blessing_program_id?: string | number
  allowComments?: boolean
  isEnded?: boolean
  isAlreadyFeedback?: boolean
}

export interface RegistrationDetail extends RegistrationItem {
  qrCodeUrl?: string
  canCheckIn: boolean
  canVote: boolean
  canFeedback: boolean
}

export interface CreateRegistrationParams {
  activityId: string
  formData?: Record<string, unknown>
}

export interface RegistrationTicketPerson {
  ticketId?: string | number
  orderNo?: string
  name?: string
  phone?: string
  email?: string
}

export interface RegistrationEntranceDetail {
  id?: string | number
  orderNo?: string
  registerTime?: string
  registerMethod?: number | string
  totalPerson?: number | string
  peopleCount?: number | string
  paidAmount?: number | string
  checkin?: boolean | number
  alreadyCheckinCount?: number | string
  activityEndTime?: string
  activityStartTime?: string
  firstTicket?: RegistrationTicketPerson
  activity?: RegistrationDetailActivity
}

export interface ProgramFeatureMeta {
  has?: boolean
  id?: string | number
}

export interface ProgramFromCodeMeta {
  blessing?: ProgramFeatureMeta
  voting?: ProgramFeatureMeta
  lottery?: ProgramFeatureMeta
}

/** registration-detail.vue → 子面板 inject('mineSubRegistrationDetail') */
export interface RegistrationDetailProvide {
  detail: RegistrationDetailRaw | null
  registrationId: string
  coverUrl: string
  displayActivityTitle: string
  displayActivityLocation: string
  displayDateRange: string
  displayOrderTime: string
  displayPaidAmount: string
  displayHeroPrice: string
  showTopFeedbackButton: boolean
  canShowQrCode: boolean
  entryQrcodeText: string
  displayStatus: RegistrationDisplayStatus
  specialImage: string
  stateText: string
  stateTheme: string
  successIconUrl: string
  isEndedFromFeedback: boolean
  showProgramVotingEntry: boolean
  showBlessingEntry: boolean
  isAlreadyFeedback: boolean
  isAnnualMeeting: boolean
  shouldShowOrderCheckinHint: boolean
  alreadyCheckinCount: number
  totalPerson: number
  loginPhone: string
  visibleLotteryCodes: RegistrationLotteryCode[]
  openActivityFeedback: () => void
  handleStateAction: () => void | Promise<void>
  openProgramVoting: () => void | Promise<void>
  openLeaveComments: () => void | Promise<void>
  getWinItemTitle: (winItem?: RegistrationLotteryCode['win_item']) => string
  maskPhone: (phone?: string) => string
}


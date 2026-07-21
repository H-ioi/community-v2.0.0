/**
 * 活动报名记录（entrance）：列表、详情。
 * 与 activity 模块共用 activityExternal 网关与 VERSION 头。
 */
import type { GatewaySuccessPayload } from '@/types/modules/http'
import type {
  RegistrationDetailActivity,
  RegistrationDetailQuery,
  RegistrationDetailRaw,
  RegistrationListItem,
  RegistrationListPageResult,
  RegistrationListQuery
} from '@/types/modules/registration'
import { ACTIVITY_EXTERNAL_BASE } from '@/utils/api-endpoints'
import {
  activityExternalHeaders,
  mapApiResponse,
  unwrapActivityExternalPage
} from '@/utils/modules/activity-external'
import { request } from '@/utils/request'

function readRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  return value as Record<string, unknown>
}

function coerceScalar(value: unknown): string | number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }
  return undefined
}

function coerceBooleanOrNumber(value: unknown): number | boolean | undefined {
  if (value === undefined || value === null) {
    return undefined
  }
  if (typeof value === 'boolean' || typeof value === 'number') {
    return value
  }
  return undefined
}

function normalizeRegistrationListItem(raw: RegistrationListItem): RegistrationListItem {
  const root = readRecord(raw)
  const activityRaw = readRecord(raw.activity ?? root.activity)
  const fromCodeRaw = readRecord(root.fromCode)

  const activityId = coerceScalar(
    raw.activityId ?? raw.activity_id ?? activityRaw.id ?? activityRaw.activityId
  )
  const startDate = String(activityRaw.start_date || '')
  const startTime = String(activityRaw.start_time || '').slice(0, 5)
  const endDate = String(activityRaw.end_date || activityRaw.start_date || '')
  const endTime = String(activityRaw.end_time || '').slice(0, 5)

  const totalPerson = Number(
    raw.ticketCount ?? raw.totalPerson ?? raw.peopleCount ?? root.total_person ?? root.person ?? 0
  )
  const totalPrice = Number(raw.totalPrice ?? raw.fee ?? root.fee ?? 0)

  const startFromField = String(raw.activityStartTime ?? '')
    .replace('T', ' ')
    .trim()
  const activityStartTime =
    startFromField || `${startDate}${startDate && startTime ? ` ${startTime}` : ''}`.trim()

  const lotteryFromCode = readRecord(fromCodeRaw.lottery)
  const lottery =
    raw.lottery ??
    (lotteryFromCode.has !== undefined ? { has: Boolean(lotteryFromCode.has) } : undefined)
  const resolvedHasLottery =
    raw.hasLottery ?? (lottery?.has ? 1 : undefined) ?? root.has_lottery ?? activityRaw.hasLottery

  return {
    ...raw,
    id: coerceScalar(raw.id ?? root.entrance_id ?? root.registrationId),
    activityId,
    activity_id: activityId,
    activityName: String(
      raw.activityName ?? activityRaw.activityCnName ?? activityRaw.cn_name ?? ''
    ),
    activityEnName: String(
      raw.activityEnName ?? activityRaw.activityEnName ?? activityRaw.en_name ?? ''
    ),
    activityImage: String(raw.activityImage ?? activityRaw.imageUrl ?? activityRaw.image ?? ''),
    activityStartTime,
    activityEndTime: String(
      raw.activityEndTime ??
        activityRaw.activityEndTime ??
        `${endDate}${endDate && endTime ? ` ${endTime}` : ''}`.trim()
    ),
    activityAddress: String(
      raw.activityAddress ?? activityRaw.addressCn ?? activityRaw.cn_location ?? ''
    ),
    activityAddressEn: String(
      raw.activityAddressEn ?? activityRaw.addressEn ?? activityRaw.en_location ?? ''
    ),
    activityStatus: coerceScalar(
      raw.activityStatus ?? activityRaw.activityStatus ?? activityRaw.status
    ),
    totalPrice,
    fee: totalPrice,
    ticketCount: totalPerson,
    totalPerson,
    peopleCount: totalPerson,
    hasLottery: coerceBooleanOrNumber(resolvedHasLottery),
    lottery
  }
}

function normalizeRegistrationPageItems(items: RegistrationListItem[]): RegistrationListItem[] {
  return items.map((item) => normalizeRegistrationListItem(item))
}

function unwrapRegistrationPage(payload: unknown): RegistrationListPageResult {
  return unwrapActivityExternalPage(payload, normalizeRegistrationPageItems)
}

function normalizeRegistrationDetail(raw: RegistrationDetailRaw): RegistrationDetailRaw {
  const root = readRecord(raw)
  const activityRaw = readRecord(raw.activity)
  const firstTicketRaw = readRecord(raw.firstTicket ?? root.first_ticket)

  const startDate = String(activityRaw.start_date || '')
  const startTime = String(activityRaw.start_time || '').slice(0, 8)
  const endDate = String(activityRaw.end_date || activityRaw.start_date || '')
  const endTime = String(activityRaw.end_time || '').slice(0, 8)

  const activity: RegistrationDetailActivity = {
    ...raw.activity,
    id: coerceScalar(activityRaw.id ?? activityRaw.activityId),
    activityCnName: String(
      activityRaw.activityCnName ?? activityRaw.cn_name ?? activityRaw.activity_cn_name ?? ''
    ),
    activityEnName: String(
      activityRaw.activityEnName ?? activityRaw.en_name ?? activityRaw.activity_en_name ?? ''
    ),
    addressCn: String(activityRaw.addressCn ?? activityRaw.cn_location ?? ''),
    addressEn: String(activityRaw.addressEn ?? activityRaw.en_location ?? ''),
    imageUrl: String(activityRaw.imageUrl ?? activityRaw.image ?? ''),
    ticketPrice: coerceScalar(activityRaw.ticketPrice ?? activityRaw.ticket_price) ?? 0,
    activityStartTime: String(
      activityRaw.activityStartTime || `${startDate}${startTime ? ` ${startTime}` : ''}`.trim()
    ),
    activityEndTime: String(
      activityRaw.activityEndTime || `${endDate}${endTime ? ` ${endTime}` : ''}`.trim()
    ),
    checkinMethod: coerceScalar(
      activityRaw.registerMethodRaw ??
        activityRaw.checkinMethod ??
        raw.registerMethod ??
        activityRaw.register_method ??
        activityRaw.registerMethod
    ),
    registerMethod: coerceScalar(
      activityRaw.registerMethodRaw ??
        raw.registerMethod ??
        activityRaw.registerMethod ??
        activityRaw.register_method ??
        activityRaw.checkinMethod
    ),
    can_checkin: coerceBooleanOrNumber(activityRaw.can_checkin ?? activityRaw.canCheckin),
    canCheckin: coerceBooleanOrNumber(activityRaw.canCheckin ?? activityRaw.can_checkin),
    activityStatus: coerceScalar(activityRaw.activityStatus ?? activityRaw.status),
    status: coerceScalar(activityRaw.status ?? activityRaw.activityStatus),
    isAnnualMeeting: coerceBooleanOrNumber(
      activityRaw.isAnnualMeeting ?? activityRaw.is_annual_meeting
    ),
    is_annual_meeting: coerceBooleanOrNumber(
      activityRaw.is_annual_meeting ?? activityRaw.isAnnualMeeting
    )
  }

  return {
    ...raw,
    orderNo: String(raw.orderNo ?? firstTicketRaw.orderNo ?? firstTicketRaw.outer_id ?? ''),
    registerMethod: coerceScalar(
      raw.registerMethod ??
        activityRaw.registerMethodRaw ??
        activityRaw.registerMethod ??
        activityRaw.checkinMethod
    ),
    registerTime: String(raw.registerTime ?? root.created_at ?? ''),
    totalPerson: coerceScalar(raw.totalPerson ?? raw.peopleCount ?? root.total_person),
    paidAmount: coerceScalar(raw.paidAmount ?? root.paid_amount),
    alreadyCheckinCount: coerceScalar(
      raw.alreadyCheckinCount ?? root.already_checkin_count
    ),
    activityStatus: coerceScalar(
      raw.activityStatus ?? activityRaw.activityStatus ?? activityRaw.status
    ),
    checkin: coerceBooleanOrNumber(raw.checkin ?? root.checkin),
    qrcode: String(raw.qrcode ?? root.qrcode ?? ''),
    firstTicket: {
      ticketId: coerceScalar(firstTicketRaw.ticketId ?? firstTicketRaw.ticket_id),
      name: String(firstTicketRaw.name ?? ''),
      phone: String(firstTicketRaw.phone ?? ''),
      email: String(firstTicketRaw.email ?? ''),
      orderNo: String(firstTicketRaw.orderNo ?? firstTicketRaw.outer_id ?? ''),
      checkin: coerceBooleanOrNumber(firstTicketRaw.checkin)
    },
    activity
  }
}

function unwrapRegistrationDetail(payload: unknown): RegistrationDetailRaw | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }
  const gateway = payload as GatewaySuccessPayload<RegistrationDetailRaw>
  if (gateway.success === false) {
    return null
  }
  const inner = gateway.data ?? payload
  if (!inner || typeof inner !== 'object' || Array.isArray(inner)) {
    return null
  }
  return normalizeRegistrationDetail(inner as RegistrationDetailRaw)
}

function cleanQuery(query: RegistrationListQuery) {
  const next: Record<string, string | number> = {}
  const activityId = query.activityId ?? query.activity_id
  const parentId = query.parentId ?? query.parent_id
  if (activityId !== undefined && activityId !== '') {
    next.activityId = activityId
  }
  if (parentId !== undefined && parentId !== '') {
    next.parentId = parentId
  }
  if (query.current !== undefined) {
    next.current = query.current
  }
  if (query.size !== undefined) {
    next.size = query.size
  }
  return next
}

function cleanDetailQuery(query: RegistrationDetailQuery) {
  const next: Record<string, string | number> = {}
  const registrationId = query.registrationId ?? query.id
  const activityId = query.activityId ?? query.activity_id
  const parentId = query.parentId ?? query.parent_id
  if (activityId !== undefined && activityId !== '') {
    next.activityId = activityId
  }
  if (parentId !== undefined && parentId !== '') {
    next.parentId = parentId
  }
  if (registrationId !== undefined && registrationId !== '') {
    next.registrationId = registrationId
  }
  return next
}

const registrationApi = {
  listPage: {
    url: `${ACTIVITY_EXTERNAL_BASE}/entrance`,
    name: '报名记录分页',
    get: async function (this: { url: string }, query: RegistrationListQuery) {
      const response = await request<RegistrationListPageResult>({
        url: this.url,
        method: 'GET',
        platform: 'new',
        data: cleanQuery(query),
        header: activityExternalHeaders()
      })
      return mapApiResponse(response, unwrapRegistrationPage)
    }
  },

  findEntranceByActivity: {
    name: '按活动查报名详情',
    get: async function (activityId: string | number, parentId: string | number) {
      const listResponse = await registrationApi.listPage.get({
        parentId,
        activityId,
        current: 1,
        size: 1
      })
      if (listResponse.code !== 0 || !listResponse.data?.data.length) {
        return { ...listResponse, data: null }
      }
      const item = listResponse.data.data[0]
      if (!item.id) {
        return { ...listResponse, data: null }
      }
      return registrationApi.detail.get({
        id: item.id,
        activityId,
        parentId
      })
    }
  },

  detail: {
    url: `${ACTIVITY_EXTERNAL_BASE}/entrance`,
    name: '报名详情',
    get: async function (this: { url: string }, query: RegistrationDetailQuery) {
      const registrationId = query.registrationId ?? query.id
      const response = await request<RegistrationDetailRaw>({
        url: `${this.url}/${registrationId}`,
        method: 'GET',
        platform: 'new',
        data: cleanDetailQuery(query),
        header: activityExternalHeaders()
      })
      return mapApiResponse(response, unwrapRegistrationDetail)
    }
  }
}

export default registrationApi

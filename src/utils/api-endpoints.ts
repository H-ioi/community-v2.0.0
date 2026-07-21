/** 新网关根路径（多模块共用） */
export const API_NEW_BASE_URL = import.meta.env.VITE_API_NEW_BASE_URL

/** 登录/legacy 网关根路径（多模块共用） */
export const API_LOGIN_BASE_URL = import.meta.env.VITE_API_LOGIN_BASE_URL

/** ISA Gateway 根路径（attendance / clinic / medical） */
export const ISA_BASE = import.meta.env.VITE_API_ISA_GATEWAY_BASE_URL

/** legacy java 根路径（grade / timetable） */
export const JAVA_BASE = import.meta.env.VITE_API_JAVA_BASE_URL

/** 附件上传服务（attendance / clinic / customer-service） */
export const UPLOAD_URL = 'https://upload.isagzth.com/upload/'

/** 新 content 服务前缀（home + content） */
export const CONTENT_BASE = `${API_NEW_BASE_URL}/content`

/** legacy content 前端前缀（home + content fallback） */
export const LEGACY_CONTENT_BASE = `${API_LOGIN_BASE_URL}/content/api/v1/frontend`

/** legacy 投票前缀（content） */
export const LEGACY_VOTING_BASE = `${LEGACY_CONTENT_BASE}/voting`

/** legacy 支付等根路径 */
export const API_LEGACY_BASE_URL = import.meta.env.VITE_API_LEGACY_BASE_URL

/** 泰迪订单/缴费根路径 */
export const TAIDII_ORDER_BASE_URL = import.meta.env.VITE_API_TAIDII_ORDER_BASE_URL

/** 在线客服 REST 根路径 */
export const CUSTOMER_SERVICE_BASE = import.meta.env.VITE_API_CUSTOMER_SERVICE_BASE_URL

/** 小程序 miniapp 聚合前缀（home banner / recommended） */
export const MINIAPP_BASE = `${API_NEW_BASE_URL}/miniapp`

/** 校园活动外部网关前缀 */
export const ACTIVITY_EXTERNAL_BASE = `${API_NEW_BASE_URL}/activityExternal/activity`

/** 活动大屏 H5 前缀 */
export const ACTIVITY_SCREEN_H5_BASE = `${API_NEW_BASE_URL}/activity/ScreenH5`

/** 校车 common / order 前缀 */
export const BUS_COMMON_BASE = `${API_NEW_BASE_URL}/buscommon`
export const BUS_ORDER_BASE = `${API_NEW_BASE_URL}/busorder`

/** 泰迪钉钉订单 API 前缀 */
export const TAIDII_ORDER_PREFIX = `${TAIDII_ORDER_BASE_URL}/api/dingding`

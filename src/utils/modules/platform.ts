/**
 * 运行时平台判断（编译期 UNI_PLATFORM）。
 * 跨端差异分支须配合注释说明原因，见 docs/重构大纲.md §2.1。
 */

/** 微信小程序：支付、getPhoneNumber、自定义 tabBar 等行为与 H5 不同 */
export function isWeapp() {
  // #ifdef MP-WEIXIN
  return true
  // #endif
  // #ifndef MP-WEIXIN
  return false
  // #endif
}

type UniWindowInfo = {
  statusBarHeight?: number
  windowWidth?: number
}

type UniWithWindowInfo = typeof uni & {
  getWindowInfo?: () => UniWindowInfo
}

/** 窗口尺寸：优先 getWindowInfo，避免微信 getSystemInfoSync 弃用告警 */
export function getWindowMetrics() {
  const uniApi = uni as UniWithWindowInfo
  if (typeof uniApi.getWindowInfo === 'function') {
    const info = uniApi.getWindowInfo()
    return {
      statusBarHeight: info.statusBarHeight ?? 0,
      windowWidth: info.windowWidth ?? 375
    }
  }

  const legacy = uni.getSystemInfoSync()
  return {
    statusBarHeight: legacy.statusBarHeight ?? 0,
    windowWidth: legacy.windowWidth ?? 375
  }
}

<template>
  <view v-if="isLoggedIn" class="student-switcher motion-pressable" @tap="handleStudentSwitch">
    <text
      class="student-switcher__name motion-enter-fade"
      :class="{ 'motion-enter-active': nameEnterActive }">
      {{ displayName }}
    </text>
    <image class="student-switcher__icon" :src="studentSwitchIconUrl" mode="widthFix" alt="" />
  </view>
</template>

<script setup lang="ts">
import { useAuth } from '@/composables/use-auth'
import { useStudentContext } from '@/composables/use-student-context'
import { authNavigateTo } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

// 全局浮层：仅登录后展示，供多页复用当前绑定学生快捷切换
const { t } = useI18n()
const studentSwitchIconUrl = getMediaUrl('jiaoseqiehuan.png')
const { isLoggedIn } = useAuth()
const { currentStudent, fetchStudents } = useStudentContext()

// 学生姓名字段因校区/录入来源不同，按旧工程优先级回退；无学生时引导「添加学生」
const displayName = computed(
  () =>
    currentStudent.value?.en_name ||
    currentStudent.value?.ch_name ||
    currentStudent.value?.cn_name ||
    currentStudent.value?.name ||
    t('publicGate.studentSwitcherAdd')
)

const nameEnterActive = ref(true)

// 切换学生后重触发入场动效，避免名字瞬时跳变
watch(displayName, () => {
  nameEnterActive.value = false
  void nextTick(() => {
    nameEnterActive.value = true
  })
})

onMounted(() => {
  if (isLoggedIn.value) {
    void fetchStudents().catch(() => undefined)
  }
})

// formPath 供切换页选完学生后回到来源页（成绩/课表/首页 Feed 等）
function handleStudentSwitch() {
  const pages = (
    globalThis as unknown as { getCurrentPages: () => Array<{ route?: string }> }
  ).getCurrentPages()
  const current = pages[pages.length - 1]
  const formPath = current?.route ? `/${current.route}` : '/pages/home/index'

  authNavigateTo(`/pages/grade/changestudent?formPath=${encodeURIComponent(formPath)}`)
}
</script>

<style scoped lang="scss">
.student-switcher {
  position: fixed;
  right: 0;
  bottom: calc(260rpx + env(safe-area-inset-bottom));
  z-index: 98;
  display: flex;
  align-items: center;
  height: 100rpx;
  max-width: 220rpx;
  padding: 0 10rpx 0 30rpx;
  color: #fff;
  background: #44607b;
  border-radius: 100rpx 0 0 100rpx;
  box-shadow: 0 0 10rpx rgba(0, 0, 0, 0.31);

  &__name {
    width: 120rpx;
    overflow: hidden;
    font-size: 30rpx;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__icon {
    width: 42rpx;
    height: 42rpx;
    margin-left: 10rpx;
  }
}
</style>

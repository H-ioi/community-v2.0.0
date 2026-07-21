<template>
  <view class="home-mini-program">
    <view class="home-mini-program__row">
      <view
        v-for="item in miniProgramItems"
        :key="item.id"
        class="home-mini-program__item motion-pressable"
        @tap="openMiniProgram(item)">
        <image class="home-mini-program__icon" :src="item.icon" mode="widthFix" />
        <text class="home-mini-program__label">{{ t(item.labelKey) }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useStudentContext } from '@/composables/use-student-context'
import type { HomeMiniProgramItem } from '@/types/modules/home'
import { getMediaUrl } from '@/utils/modules/media'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const emit = defineEmits<{
  pending: []
}>()

const { t } = useI18n()
const { currentStudent, students } = useStudentContext()

const miniProgramItems: HomeMiniProgramItem[] = [
  {
    id: 'isaAcademy',
    icon: getMediaUrl('icon_logo_ISAAcademy.png'),
    labelKey: 'home.miniProgramAcademy'
  },
  { id: 'isaIc', icon: getMediaUrl('icon_logo_ISAIC.png'), labelKey: 'home.miniProgramIc' },
  {
    id: 'isaStore',
    icon: getMediaUrl('icon_logo_CampusStore.png'),
    labelKey: 'home.miniProgramStore'
  },
  {
    id: 'isaCharityFund',
    icon: getMediaUrl('icon_logo_CharityFund.png'),
    labelKey: 'home.miniProgramCharity'
  }
]

const MINI_PROGRAM_APP_IDS: Record<HomeMiniProgramItem['id'], { appId: string; path: string }> = {
  isaAcademy: { appId: 'wx02420a023de17c00', path: '/pages/index/index' },
  isaIc: { appId: 'wxca5b9903f9fbf6c6', path: '/pages/innovationcenter/index/index' },
  isaStore: { appId: 'wx4e091bade553e06e', path: 'pages/home/index' },
  isaCharityFund: { appId: 'wx69f6bd923d89d8cf', path: '/pages/home/index' }
}

const currentStudentIndex = computed(() => {
  const student = currentStudent.value
  if (!student || students.value.length === 0) {
    return 0
  }
  const currentId = student.id ?? student.student_id ?? student.admission_no ?? student.admissonNo
  const index = students.value.findIndex((item) => {
    const studentId = item.id ?? item.student_id ?? item.admission_no ?? item.admissonNo
    return (
      currentId !== undefined && studentId !== undefined && String(studentId) === String(currentId)
    )
  })
  return index >= 0 ? index : 0
})

function openMiniProgram(item: HomeMiniProgramItem) {
  // #ifdef MP-WEIXIN
  const target = MINI_PROGRAM_APP_IDS[item.id]
  const token = uni.getStorageSync('cm_token') || ''
  // extraData 与爱莎学院回流登录约定对称：from + token + 当前学生下标
  uni.navigateToMiniProgram({
    appId: target.appId,
    path: target.path,
    extraData: {
      from: 'isa_parent',
      token,
      currentStudentId: currentStudentIndex.value
    }
  })
  // #endif
  // #ifndef MP-WEIXIN
  emit('pending')
  // #endif
}
</script>

<style scoped lang="scss">
.home-mini-program {
  padding: 20rpx 0 26rpx;
  margin-bottom: 20rpx;
  background: #2a3f54;

  &__row {
    display: flex;
    justify-content: space-around;
    padding: 0 20rpx;
  }

  &__item {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    min-width: 0;
  }

  &__icon {
    width: 80rpx;
    height: 80rpx;
  }

  &__label {
    margin-top: 10rpx;
    overflow: hidden;
    font-size: 26rpx;
    line-height: 1.3;
    color: #fff;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>

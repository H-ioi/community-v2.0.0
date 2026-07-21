<template>
  <view class="campus-visit-page">
    <page-nav-bar title-key="nav.appointmentCampusTitle" variant="light" />

    <auth-gate>
      <scroll-view class="campus-visit-page__scroll" scroll-y :show-scrollbar="false">
        <view
          v-for="school in sortedSchools"
          :key="school.id"
          class="campus-visit-page__card motion-pressable"
          @tap="openSchoolVisit(school)">
          <image
            class="campus-visit-page__photo"
            :src="getMediaUrl(school.photo)"
            mode="widthFix" />
          <text class="campus-visit-page__name">{{ t(school.nameKey) }}</text>
        </view>
        <view class="campus-visit-page__bottom-spacer" />
      </scroll-view>
    </auth-gate>
  </view>
</template>

<script setup lang="ts">
import AuthGate from '@/components/common/auth-gate.vue'
import PageNavBar from '@/components/common/page-nav-bar.vue'
import { useStudentContext } from '@/composables/use-student-context'
import {
  CAMPUS_VISIT_SCHOOLS,
  SCIENCE_CITY_SCHOOL_ID,
  type CampusVisitSchool
} from '@/types/modules/appointment'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { onShow } from '@dcloudio/uni-app'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { currentStudent } = useStudentContext()

const sortedSchools = computed(() => {
  const externId = String(currentStudent.value?.school?.extern_id ?? '').trim()
  if (!externId) {
    return CAMPUS_VISIT_SCHOOLS
  }
  const matched = CAMPUS_VISIT_SCHOOLS.filter((item) => item.schoolId === externId)
  const others = CAMPUS_VISIT_SCHOOLS.filter((item) => item.schoolId !== externId)
  return [...matched, ...others]
})

onShow(() => {
  uni.setNavigationBarTitle({ title: t('nav.appointmentCampusTitle') })
})

function openSchoolVisit(school: CampusVisitSchool) {
  if (school.schoolId === SCIENCE_CITY_SCHOOL_ID) {
    authNavigate({
      url: '/pages/appointment/visit/science-city',
      requireAuth: true
    })
    return
  }

  // #ifdef MP-WEIXIN
  uni.navigateToMiniProgram({
    appId: school.miniProgram.appId,
    path: school.miniProgram.path
  })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({ title: t('appointment.miniProgramOnly'), icon: 'none' })
  // #endif
}
</script>

<style scoped lang="scss">
.campus-visit-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fb;

  &__scroll {
    flex: 1;
    box-sizing: border-box;
    padding: 30rpx;
  }

  &__card {
    margin-bottom: 30rpx;
    overflow: hidden;
    border-radius: 12rpx;
    background: #fff;
  }

  &__photo {
    display: block;
    width: 100%;
  }

  &__name {
    display: block;
    padding: 20rpx 24rpx 24rpx;
    font-size: 28rpx;
    line-height: 40rpx;
    color: #333;
  }

  &__bottom-spacer {
    height: 40rpx;
  }
}
</style>

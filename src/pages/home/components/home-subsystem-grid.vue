<template>
  <view v-if="layout" class="home-subsystem">
    <view class="home-subsystem__primary">
      <view
        class="home-subsystem__primary-left motion-pressable"
        @tap="handleSubsystemTap(layout.primaryLeft)">
        <image
          class="home-subsystem__card-image home-subsystem__card-image--tall"
          :src="layout.primaryLeft.icon"
          mode="aspectFill" />
        <view class="home-subsystem__overlay">
          <text class="home-subsystem__name">{{ t(layout.primaryLeft.nameKey) }}</text>
          <text v-if="layout.primaryLeft.textKey" class="home-subsystem__text">
            {{ t(layout.primaryLeft.textKey) }}
          </text>
        </view>
      </view>

      <view class="home-subsystem__primary-right">
        <view
          class="home-subsystem__primary-right-top motion-pressable"
          @tap="handleSubsystemTap(layout.primaryRightTop)">
          <image
            class="home-subsystem__card-image home-subsystem__card-image--medium"
            :src="layout.primaryRightTop.icon"
            mode="aspectFill" />
          <view class="home-subsystem__overlay">
            <text class="home-subsystem__name">{{ t(layout.primaryRightTop.nameKey) }}</text>
            <text v-if="layout.primaryRightTop.textKey" class="home-subsystem__text">
              {{ t(layout.primaryRightTop.textKey) }}
            </text>
          </view>
        </view>
        <view
          class="home-subsystem__primary-right-bottom motion-pressable"
          @tap="handleSubsystemTap(layout.primaryRightBottom)">
          <image
            class="home-subsystem__card-image home-subsystem__card-image--short"
            :src="layout.primaryRightBottom.icon"
            mode="aspectFill" />
          <view class="home-subsystem__overlay">
            <text class="home-subsystem__name">
              {{ t(layout.primaryRightBottom.nameKey) }}
            </text>
          </view>
        </view>
      </view>
    </view>

    <view class="home-subsystem__secondary">
      <view
        v-for="(item, index) in layout.secondary"
        :key="item.id"
        class="home-subsystem__secondary-item motion-pressable"
        :class="{ 'home-subsystem__secondary-item--left': index % 2 === 0 }"
        @tap="handleSubsystemTap(item)">
        <image
          class="home-subsystem__card-image home-subsystem__card-image--secondary"
          :src="item.icon"
          mode="aspectFill" />
        <view class="home-subsystem__overlay">
          <text class="home-subsystem__name">{{ t(item.nameKey) }}</text>
          <text v-if="item.textKey" class="home-subsystem__text">{{ t(item.textKey) }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { HomeSubsystemItem } from '@/types/modules/home'
import type { StudentItem } from '@/types/modules/user'
import { authNavigate } from '@/utils/auth-router'
import { getMediaUrl } from '@/utils/modules/media'
import { isStudentInSchool } from '@/utils/modules/student-status'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  currentStudent: StudentItem | null
}>()

const { t } = useI18n()

const SUBSYSTEM_ROUTES: Partial<Record<string, string>> = {
  scores: '/pages/grade/gradelist',
  clinic: '/pages/student/clinic/index',
  attendance: '/pages/student/attendance/index',
  timetable: '/pages/student/timetable/index',
  schoolBus: '/pages/student/schoolBus/index',
  catering: '/pages/student/catering/index',
  boarding: '/pages/student/boarding/index'
}

const items = computed(() => {
  const currentStudent = props.currentStudent
  if (!currentStudent || !isStudentInSchool(currentStudent)) {
    return []
  }
  const externId = currentStudent.school?.extern_id
  // 部分校区无寄宿业务，按 externId 隐藏寄宿入口
  const boardingHidden = externId === 'CL2-1312' || externId === 'CL1-ISG'
  const primaryItems: HomeSubsystemItem[] = [
    {
      id: 'scores',
      nameKey: 'home.subsystemScores',
      textKey: 'home.subsystemScoresText',
      icon: getMediaUrl('icon_home_Scores.png'),
      page: 'grade/gradelist',
      show: true
    },
    {
      id: 'timetable',
      nameKey: 'home.subsystemTimetable',
      textKey: 'home.subsystemTimetableText',
      icon: getMediaUrl('icon_home_TimeTable.png'),
      page: 'student/timetable/index',
      show: true
    },
    {
      id: 'attendance',
      nameKey: 'home.subsystemAttendance',
      icon: getMediaUrl('icon_home_Attendance.png'),
      page: 'student/attendance/index',
      show: true
    }
  ]
  const secondaryItems: HomeSubsystemItem[] = [
    {
      id: 'clinic',
      nameKey: 'home.subsystemClinic',
      textKey: 'home.subsystemClinicText',
      icon: getMediaUrl('icon_home_Clinic.png'),
      page: 'student/clinic/index',
      show: true
    },
    {
      id: 'schoolBus',
      nameKey: 'home.subsystemSchoolBus',
      textKey: 'home.subsystemSchoolBusText',
      icon: getMediaUrl('icon_home_Bus.png'),
      page: 'student/schoolBus/index',
      show: true
    },
    {
      id: 'boarding',
      nameKey: 'home.subsystemBoarding',
      icon: getMediaUrl('icon_home_Boarding.png'),
      page: 'student/boarding/index',
      show: !boardingHidden
    },
    {
      id: 'catering',
      nameKey: 'home.subsystemCatering',
      icon: getMediaUrl('icon_home_Catering.png'),
      page: 'student/catering/index',
      show: true
    }
  ]
  return [...primaryItems, ...secondaryItems]
})

const layout = computed(() => {
  const visible = items.value.filter((item) => item.show)
  if (visible.length < 4) {
    return null
  }
  const [primaryLeft, primaryRightTop, primaryRightBottom, ...secondary] = visible
  if (!primaryLeft || !primaryRightTop || !primaryRightBottom) {
    return null
  }
  return {
    primaryLeft,
    primaryRightTop,
    primaryRightBottom,
    secondary
  }
})

function handleSubsystemTap(item: HomeSubsystemItem) {
  if (!item.page) {
    return
  }

  const route = SUBSYSTEM_ROUTES[item.id]
  if (!route) {
    return
  }

  authNavigate({
    url: route,
    requireAuth: true
  })
}
</script>

<style scoped lang="scss">
.home-subsystem {
  padding: 0 30rpx 20rpx;

  &__primary {
    margin-top: 20rpx;
    overflow: hidden;

    &::after {
      display: block;
      clear: both;
      content: '';
    }
  }

  &__primary-left,
  &__primary-right {
    box-sizing: border-box;
    width: 50%;
  }

  &__primary-left {
    float: left;
    padding-right: 9rpx;
  }

  &__primary-right {
    float: right;
    padding-left: 9rpx;
  }

  &__primary-right-top {
    margin-bottom: 18rpx;
  }

  &__primary-left,
  &__primary-right-top,
  &__primary-right-bottom,
  &__secondary-item {
    position: relative;
    overflow: hidden;
    border-radius: 12rpx;
  }

  &__secondary {
    clear: both;
    padding-top: 18rpx;
    overflow: hidden;

    &::after {
      display: block;
      clear: both;
      content: '';
    }
  }

  &__secondary-item {
    float: left;
    width: 50%;
    margin-bottom: 18rpx;
    box-sizing: border-box;

    &--left {
      padding-right: 9rpx;
    }

    &:not(&--left) {
      padding-left: 9rpx;
    }
  }

  &__card-image {
    display: block;
    width: 100%;

    &--tall {
      height: 356rpx;
    }

    &--medium {
      height: 169rpx;
    }

    &--short {
      height: 169rpx;
    }

    &--secondary {
      height: 148rpx;
    }
  }

  &__overlay {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    padding: 20rpx 30rpx;
    pointer-events: none;
  }

  &__name {
    display: block;
    font-size: 34rpx;
    font-weight: 600;
    line-height: 48rpx;
    color: #000;
  }

  &__text {
    display: block;
    margin-top: 4rpx;
    font-size: 20rpx;
    line-height: 28rpx;
    color: #666;
  }
}
</style>

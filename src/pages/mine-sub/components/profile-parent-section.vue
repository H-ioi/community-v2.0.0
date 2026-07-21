<template>
  <view class="profile-page__section">
    <text class="profile-page__section-title">{{ t('profile.parentInfoTitle') }}</text>

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.nameOfParent') }}</text>
      <input
        v-model="profile.form.name_of_parent"
        class="profile-page__input"
        type="text"
        maxlength="30"
        :placeholder="t('profile.nameOfParentPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.targetSchool') }}</text>
      <picker
        mode="selector"
        :range="profile.targetSchoolLabels"
        :value="profile.pickerIndex(profile.TARGET_SCHOOL_IDS, profile.form.target_school_programmes)"
        @change="profile.handleTargetSchoolChange">
        <view class="profile-page__picker">
          <text
            :class="[
              'profile-page__picker-text',
              { 'profile-page__picker-text--placeholder': !profile.form.target_school_programmes }
            ]">
            {{
              profile.pickerLabel(
                profile.TARGET_SCHOOL_IDS,
                profile.form.target_school_programmes,
                profile.targetSchoolLabels
              ) || t('profile.targetSchoolPlaceholder')
            }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="profile-page__picker-arrow" />
        </view>
      </picker>
    </view>

    <view v-if="profile.showLiwanFields" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.grade_intentions"
        :label="String(t('profile.gradeIntention'))"
        :options="profile.gradeIntentionOptions" />
    </view>

    <template v-if="profile.showScienceCityParentFields">
      <view class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.wechatId') }}</text>
        <input
          v-model="profile.form.wechat_id"
          class="profile-page__input"
          type="text"
          maxlength="30"
          :placeholder="t('profile.wechatIdPlaceholder')"
          placeholder-class="profile-page__placeholder" />
      </view>

      <view class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.carPlateNumber') }}</text>
        <input
          v-model="profile.form.car_plate_number_if_drive"
          class="profile-page__input"
          type="text"
          maxlength="30"
          :placeholder="t('profile.carPlateNumberPlaceholder')"
          placeholder-class="profile-page__placeholder" />
      </view>

      <view class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.numberOfParticipants') }}</text>
        <input
          v-model="profile.form.number_of_participants"
          class="profile-page__input"
          type="number"
          :placeholder="t('profile.numberOfParticipantsPlaceholder')"
          placeholder-class="profile-page__placeholder" />
      </view>
    </template>

    <template v-if="profile.form.target_school_programmes > 0">
      <view v-if="profile.showTargetDepartment" class="profile-page__field">
        <profile-multi-choice
          v-model="profile.form.target_department"
          :label="String(t('profile.targetDepartment'))"
          :options="profile.targetDepartmentOptions" />
      </view>

      <view v-if="profile.showLiwanFields" class="profile-page__field">
        <profile-multi-choice
          v-model="profile.form.intended_participation_period"
          :label="String(t('profile.intendedPeriod'))"
          :options="profile.intendedPeriodOptions" />
      </view>

      <view v-if="profile.showIdentificationAge" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.identification') }}</text>
        <picker
          mode="selector"
          :range="profile.identificationLabels"
          :value="profile.pickerIndex(profile.IDENTIFICATION_IDS, profile.form.identification)"
          @change="profile.handleIdentificationChange">
          <view class="profile-page__picker">
            <text
              :class="[
                'profile-page__picker-text',
                { 'profile-page__picker-text--placeholder': !profile.form.identification }
              ]">
              {{
                profile.pickerLabel(
                  profile.IDENTIFICATION_IDS,
                  profile.form.identification,
                  profile.identificationLabels
                ) || t('profile.identificationPlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="profile-page__picker-arrow" />
          </view>
        </picker>
      </view>

      <view v-if="profile.showIdentificationAge" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.age') }}</text>
        <picker
          mode="selector"
          :range="profile.ageLabels"
          :value="profile.pickerIndex(profile.AGE_IDS, profile.form.age)"
          @change="profile.handleAgeChange">
          <view class="profile-page__picker">
            <text
              :class="[
                'profile-page__picker-text',
                { 'profile-page__picker-text--placeholder': !profile.form.age }
              ]">
              {{
                profile.pickerLabel(profile.AGE_IDS, profile.form.age, profile.ageLabels) ||
                t('profile.agePlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="profile-page__picker-arrow" />
          </view>
        </picker>
      </view>

      <view v-if="profile.showWuhanFields" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.educationExperience') }}</text>
        <picker
          mode="selector"
          :range="profile.educationExperienceOptions.map((item) => item.label)"
          :value="profile.pickerIndex(profile.EDUCATION_EXPERIENCE_IDS, profile.form.education_experience)"
          @change="profile.handleEducationExperienceChange">
          <view class="profile-page__picker">
            <text
              :class="[
                'profile-page__picker-text',
                { 'profile-page__picker-text--placeholder': !profile.form.education_experience }
              ]">
              {{
                profile.pickerLabel(
                  profile.EDUCATION_EXPERIENCE_IDS,
                  profile.form.education_experience,
                  profile.educationExperienceOptions.map((item) => item.label)
                ) || t('profile.educationExperiencePlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="profile-page__picker-arrow" />
          </view>
        </picker>
      </view>

      <view v-if="profile.showIdentificationAge" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.abroadExperience') }}</text>
        <picker
          mode="selector"
          :range="profile.abroadExperienceOptions.map((item) => item.label)"
          :value="profile.pickerIndex(profile.ABROAD_EXPERIENCE_IDS, profile.form.studied_lived_or_worked_abroad)"
          @change="profile.handleAbroadExperienceChange">
          <view class="profile-page__picker">
            <text
              :class="[
                'profile-page__picker-text',
                {
                  'profile-page__picker-text--placeholder':
                    !profile.form.studied_lived_or_worked_abroad
                }
              ]">
              {{
                profile.pickerLabel(
                  profile.ABROAD_EXPERIENCE_IDS,
                  profile.form.studied_lived_or_worked_abroad,
                  profile.abroadExperienceOptions.map((item) => item.label)
                ) || t('profile.abroadExperiencePlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="profile-page__picker-arrow" />
          </view>
        </picker>
      </view>

      <view v-if="profile.showWuhanFields" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.occupationType') }}</text>
        <picker
          mode="selector"
          :range="profile.occupationTypeOptions.map((item) => item.label)"
          :value="profile.pickerIndex(profile.OCCUPATION_TYPE_IDS, profile.form.occupation_type)"
          @change="profile.handleOccupationTypeChange">
          <view class="profile-page__picker">
            <text
              :class="[
                'profile-page__picker-text',
                { 'profile-page__picker-text--placeholder': !profile.form.occupation_type }
              ]">
              {{
                profile.pickerLabel(
                  profile.OCCUPATION_TYPE_IDS,
                  profile.form.occupation_type,
                  profile.occupationTypeOptions.map((item) => item.label)
                ) || t('profile.occupationTypePlaceholder')
              }}
            </text>
            <app-icon
              icon="right-copy"
              color="#B8BDC7"
              size="32rpx"
              class="profile-page__picker-arrow" />
          </view>
        </picker>
        <input
          v-if="profile.showOccupationOther"
          v-model="profile.form.occupation_type_other"
          class="profile-page__input profile-page__input--nested"
          type="text"
          maxlength="60"
          :placeholder="t('profile.otherPlaceholder')"
          placeholder-class="profile-page__placeholder" />
      </view>

      <view v-if="profile.showWuhanFields" class="profile-page__field">
        <text class="profile-page__label">{{ t('profile.currentLocation') }}</text>
        <input
          v-model="profile.form.current_location"
          class="profile-page__input"
          type="text"
          maxlength="30"
          :placeholder="t('profile.currentLocationPlaceholder')"
          placeholder-class="profile-page__placeholder" />
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import ProfileMultiChoice from '@/pages/mine-sub/components/profile-multi-choice.vue'
import type { ProfileFormProvide } from '@/types/modules/profile'
import { inject, type UnwrapNestedRefs } from 'vue'
import { useI18n } from 'vue-i18n'

const profile = inject('mineSubProfileForm') as UnwrapNestedRefs<ProfileFormProvide>
const { t } = useI18n()
</script>

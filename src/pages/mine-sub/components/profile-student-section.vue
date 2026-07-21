<template>
  <view v-if="profile.showStudentSection" class="profile-page__section">
    <text class="profile-page__section-title">{{ t('profile.studentInfoTitle') }}</text>

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.nameOfStudent') }}</text>
      <input
        v-model="profile.form.name_of_student"
        class="profile-page__input"
        type="text"
        maxlength="30"
        :placeholder="t('profile.nameOfStudentPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.nationalityOfChild') }}</text>
      <input
        v-model="profile.form.nationality_of_child"
        class="profile-page__input"
        type="text"
        maxlength="30"
        :placeholder="t('profile.nationalityOfChildPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view v-if="profile.showScienceCityParentFields" class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.genderOfChild') }}</text>
      <picker
        mode="selector"
        :range="profile.genderOptions.map((item) => item.label)"
        :value="profile.pickerIndex(profile.GENDER_IDS, profile.form.gender_of_child)"
        @change="profile.handleGenderChange">
        <view class="profile-page__picker">
          <text
            :class="[
              'profile-page__picker-text',
              { 'profile-page__picker-text--placeholder': !profile.form.gender_of_child }
            ]">
            {{
              profile.pickerLabel(
                profile.GENDER_IDS,
                profile.form.gender_of_child,
                profile.genderOptions.map((item) => item.label)
              ) || t('profile.genderOfChildPlaceholder')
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

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.birthday') }}</text>
      <picker mode="date" :value="profile.form.birthday" @change="profile.handleBirthdayChange">
        <view class="profile-page__picker">
          <text
            :class="[
              'profile-page__picker-text',
              { 'profile-page__picker-text--placeholder': !profile.form.birthday }
            ]">
            {{ profile.form.birthday || t('profile.birthdayPlaceholder') }}
          </text>
          <app-icon
            icon="right-copy"
            color="#B8BDC7"
            size="32rpx"
            class="profile-page__picker-arrow" />
        </view>
      </picker>
    </view>

    <view class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.currentSchool') }}</text>
      <input
        v-model="profile.form.current_school"
        class="profile-page__input"
        type="text"
        maxlength="30"
        :placeholder="t('profile.currentSchoolPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>
  </view>
</template>

<script setup lang="ts">
import type { ProfileFormProvide } from '@/types/modules/profile'
import { inject, type UnwrapNestedRefs } from 'vue'
import { useI18n } from 'vue-i18n'

const profile = inject('mineSubProfileForm') as UnwrapNestedRefs<ProfileFormProvide>
const { t } = useI18n()
</script>

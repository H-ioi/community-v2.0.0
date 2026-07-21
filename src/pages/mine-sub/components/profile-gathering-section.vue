<template>
  <view v-if="profile.showGatheringSection" class="profile-page__section">
    <text class="profile-page__section-title">{{ t('profile.gatheringTitle') }}</text>

    <view v-if="profile.showScienceCityGatheringFields" class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.englishLevel') }}</text>
      <picker
        mode="selector"
        :range="profile.englishLevelOptions.map((item) => item.label)"
        :value="
          profile.pickerIndex(profile.ENGLISH_LEVEL_IDS, profile.form.what_is_your_childs_current_level_of_english)
        "
        @change="profile.handleEnglishLevelChange">
        <view class="profile-page__picker">
          <text
            :class="[
              'profile-page__picker-text',
              {
                'profile-page__picker-text--placeholder':
                  !profile.form.what_is_your_childs_current_level_of_english
              }
            ]">
            {{
              profile.pickerLabel(
                profile.ENGLISH_LEVEL_IDS,
                profile.form.what_is_your_childs_current_level_of_english,
                profile.englishLevelOptions.map((item) => item.label)
              ) || t('profile.englishLevelPlaceholder')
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

    <view v-if="profile.showScienceCityGatheringFields" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.channels"
        :label="String(t('profile.channels'))"
        :options="profile.channelOptions" />
      <input
        v-if="profile.showChannelOther"
        v-model="profile.form.channels_other"
        class="profile-page__input profile-page__input--nested"
        type="text"
        maxlength="60"
        :placeholder="t('profile.otherPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view v-if="profile.showKnowSource" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.know_source"
        :label="String(t('profile.knowSource'))"
        :options="profile.knowSourceOptions" />
      <input
        v-if="profile.showKnowSourceOther"
        v-model="profile.form.know_source_other"
        class="profile-page__input profile-page__input--nested"
        type="text"
        maxlength="60"
        :placeholder="t('profile.otherPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view v-if="profile.showKnowSource2" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.know_source2"
        :label="String(t('profile.knowSource'))"
        :options="profile.knowSource2Options" />
      <input
        v-if="profile.showKnowSource2Other"
        v-model="profile.form.know_source_other2"
        class="profile-page__input profile-page__input--nested"
        type="text"
        maxlength="60"
        :placeholder="t('profile.otherPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view v-if="profile.showEducationalConcepts" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.educational_concepts"
        :label="String(t('profile.educationalConcepts'))"
        :options="profile.educationalConceptOptions" />
      <input
        v-if="profile.showEducationalConceptOther"
        v-model="profile.form.educational_concepts_other"
        class="profile-page__input profile-page__input--nested"
        type="text"
        maxlength="60"
        :placeholder="t('profile.otherPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>

    <view v-if="profile.showWuhanFields" class="profile-page__field">
      <text class="profile-page__label">{{ t('profile.percentageOfIncome') }}</text>
      <picker
        mode="selector"
        :range="profile.incomePercentageOptions.map((item) => item.label)"
        :value="profile.pickerIndex(profile.INCOME_PERCENTAGE_IDS, profile.form.percentage_of_income)"
        @change="profile.handleIncomePercentageChange">
        <view class="profile-page__picker">
          <text
            :class="[
              'profile-page__picker-text',
              { 'profile-page__picker-text--placeholder': !profile.form.percentage_of_income }
            ]">
            {{
              profile.pickerLabel(
                profile.INCOME_PERCENTAGE_IDS,
                profile.form.percentage_of_income,
                profile.incomePercentageOptions.map((item) => item.label)
              ) || t('profile.percentageOfIncomePlaceholder')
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

    <view v-if="profile.showHelpfulActivity" class="profile-page__field">
      <profile-multi-choice
        v-model="profile.form.helpful_activity_type"
        :label="String(t('profile.helpfulActivity'))"
        :options="profile.helpfulActivityOptions" />
      <input
        v-if="profile.showHelpfulActivityOther"
        v-model="profile.form.helpful_activity_type_other"
        class="profile-page__input profile-page__input--nested"
        type="text"
        maxlength="60"
        :placeholder="t('profile.otherPlaceholder')"
        placeholder-class="profile-page__placeholder" />
    </view>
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

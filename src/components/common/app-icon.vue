<template>
  <text class="iconfont app-icon" :class="iconClass" :style="iconStyle" />
</template>

<script setup lang="ts">
import { computed } from 'vue'

/** 语义别名 → iconfont 类名（新增图标优先在 iconfont 项目维护，此处只保留业务别名） */
type AppIconAlias = 'star-off' | 'star-on' | 'edit' | 'like-off' | 'like-on'

const ALIAS_CLASS: Record<AppIconAlias, string> = {
  'star-off': 'icon-shoucang',
  'star-on': 'icon-shoucang1',
  edit: 'icon-pinglun',
  'like-off': 'icon-dianzan',
  'like-on': 'icon-dianzan1'
}

const ALIAS_ACTIVE_COLOR: Partial<Record<AppIconAlias, string>> = {
  'star-on': '#ff9839',
  'like-on': '#ff9839'
}

const props = withDefaults(
  defineProps<{
    /** 语义别名 */
    name?: AppIconAlias
    /** 直接指定 iconfont 类名后缀，如 `bianji` → `icon-bianji` */
    icon?: string
    color?: string
    size?: string
  }>(),
  {
    name: undefined,
    icon: undefined,
    color: undefined,
    size: '36rpx'
  }
)

const iconClass = computed(() => {
  if (props.icon) {
    return props.icon.startsWith('icon-') ? props.icon : `icon-${props.icon}`
  }
  if (props.name) {
    return ALIAS_CLASS[props.name]
  }
  return ''
})

const iconStyle = computed(() => {
  const color = props.color ?? (props.name ? ALIAS_ACTIVE_COLOR[props.name] : undefined)
  return {
    fontSize: props.size,
    ...(color ? { color } : {})
  }
})
</script>

<style scoped lang="scss">
.app-icon {
  display: inline-block;
  flex: none;
  line-height: 1;
  color: #666;
}
</style>

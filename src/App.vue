<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { useAuth } from '@/composables/use-auth'

const { restoreSession } = useAuth()

onLaunch(() => {
  void restoreSession(true)
})

onShow(() => {
  void restoreSession()
})

onHide(() => {
  // Keep lifecycle hooks for cleanup/reporting.
})
</script>

<style lang="scss">
@use './app.scss';
</style>

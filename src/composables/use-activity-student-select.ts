import type { ActivityHistoryStudent } from '@/types/modules/activity'
import { ref } from 'vue'

const pendingSelections = ref<Record<string, ActivityHistoryStudent>>({})

/** 活动问卷「选择学生」跨页回传（列表页 publish → 表单页 take） */
export function useActivityStudentSelect() {
  function publishSelection(questionnaireId: string | number, student: ActivityHistoryStudent) {
    pendingSelections.value = {
      ...pendingSelections.value,
      [String(questionnaireId)]: student
    }
  }

  function takeSelection(questionnaireId: string | number): ActivityHistoryStudent | null {
    const key = String(questionnaireId)
    const student = pendingSelections.value[key]
    if (!student) {
      return null
    }
    const next = { ...pendingSelections.value }
    delete next[key]
    pendingSelections.value = next
    return student
  }

  return {
    publishSelection,
    takeSelection
  }
}

/** 旧 `customerApi.tags()` */
export interface MessageQaTag {
  id: number | string
  name?: string
  en_name?: string
}

/** 旧 `customerApi.qa({ tag_id })` */
export interface MessageQaItem {
  id: number | string
  cn_question?: string
  en_question?: string
  cn_answer?: string
  en_answer?: string
}

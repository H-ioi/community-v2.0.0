/** legacy gateway 常用请求选项：裸 token、community 场景头由 request 注入 */
export function legacyAuthOptions() {
  return {
    platform: 'legacy' as const,
    authMode: 'raw' as const
  }
}

/** legacy 明文接口：跳过 Fernet 响应解密探测 */
export function legacyNoEncryptOptions() {
  return {
    ...legacyAuthOptions(),
    noEncrypt: true as const
  }
}

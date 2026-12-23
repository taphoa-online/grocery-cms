/** Promise do test tự thả, để giữ phản hồi máy chủ giả mà không đua thời gian. */
export function createHold() {
  let release = () => {}
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  return { wait: () => promise, release: () => release() }
}

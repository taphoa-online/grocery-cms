/** Query key của đăng nhập. Phiên kết thúc → `queryClient.clear()` xoá cả nhóm này. */
export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
}

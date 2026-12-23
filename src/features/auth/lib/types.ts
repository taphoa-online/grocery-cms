/** Kiểu dữ liệu đăng nhập, khớp hợp đồng `../grocery-backend/docs/api/auth.md` (specs 002 data-model §1–§2). */

/** Vai trò lạ vẫn đọc được, không làm vỡ giao diện khi backend thêm vai trò. */
export type AdminRole = "ADMIN" | (string & {})

/** Tài khoản đang đăng nhập (= `AdminMe` của `GET /admin/auth/me`, = `TokenResponse.account`). */
export type AdminAccount = {
  email: string
  /** Rỗng khi backend trả null; hiển thị thì dùng email (accountLabel). */
  displayName: string
  role: AdminRole
}

export type TokenResponse = {
  accessToken: string
  tokenType: "Bearer"
  /** Số giây thẻ truy cập còn sống. */
  expiresIn: number
  account: AdminAccount
}

export type LoginBody = { email: string; password: string }

export type ChangePasswordBody = {
  currentPassword: string
  newPassword: string
}

/** Phiên trong bộ nhớ tab. Thời gian dạng mili-giây epoch. */
export type Session = {
  accessToken: string
  account: AdminAccount
  /** Lúc thẻ truy cập hết hạn = lúc nhận + lifetimeMs. */
  expiresAt: number
  /** Tuổi thẻ = expiresIn × 1000: dùng tính lúc gia hạn chủ động và cửa sổ tương tác (research R5). */
  lifetimeMs: number
}

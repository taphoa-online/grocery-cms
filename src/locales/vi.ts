/**
 * Toàn bộ chữ hiển thị của CMS (tiếng Việt). Component không viết chữ thẳng trong code — ESLint chặn
 * chuỗi có dấu tiếng Việt ngoài thư mục src/locales. Import qua `t` từ "@/locales".
 *
 * Giọng văn theo DESIGN.md 1.6: câu ngắn, viết hoa đầu câu, lỗi nói rõ chuyện gì xảy ra và làm gì tiếp.
 * Câu có biến viết dạng hàm.
 */
export const vi = {
  app: {
    name: "Tạp hoá CMS",
  },

  /** Chữ dùng chung của component nền (src/components/ui, src/components/patterns). */
  common: {
    close: "Đóng",
    cancel: "Huỷ",
    retry: "Thử lại",
    notifications: "Thông báo",
    copy: "Sao chép",
    copied: "Đã sao chép",
    loading: "Đang tải",
    traceId: (id: string) => `Mã tra cứu: ${id}`,
    copyTraceId: "Sao chép mã tra cứu",
  },

  nav: {
    label: "Điều hướng chính",
    skipToContent: "Bỏ qua tới nội dung",
    dashboard: "Tổng quan",
    categories: "Danh mục",
  },

  dashboard: {
    title: "Tổng quan",
    emptyTitle: "Chưa có số liệu để hiển thị",
    emptyDescription:
      "Số liệu bán hàng sẽ hiện ở đây khi cửa hàng có sản phẩm và đơn hàng.",
    goToCategories: "Quản lý danh mục",
  },

  categories: {
    title: "Danh mục",
    comingSoon: "Màn hình quản lý danh mục đang được xây dựng.",
  },

  notFound: {
    title: "Không tìm thấy trang",
    description: "Đường dẫn này không tồn tại hoặc đã được đổi.",
    backHome: "Về trang Tổng quan",
  },

  errorPage: {
    title: "Trang gặp lỗi khi hiển thị",
    description:
      "Tải lại trang để thử lại. Nếu vẫn lỗi, gửi mã tra cứu cho người quản trị hệ thống.",
    reload: "Tải lại trang",
    traceId: (id: string) => `Mã tra cứu: ${id}`,
  },

  env: {
    missing: (name: string) =>
      `Thiếu biến môi trường ${name}. Tạo file .env theo mẫu .env.example.`,
    invalid: (name: string) =>
      `Biến môi trường ${name} phải là đường dẫn bắt đầu bằng "/" hoặc URL http(s).`,
  },

  /** Thông báo theo `code` lỗi của backend (docs/api của grocery-backend) và lỗi phía client. */
  errors: {
    fallback: "Thao tác chưa thực hiện được. Thử lại sau ít phút.",
    byCode: {
      VALIDATION_FAILED:
        "Dữ liệu chưa hợp lệ. Kiểm tra lại các ô được đánh dấu.",
      MALFORMED_REQUEST:
        "Dữ liệu gửi lên không đọc được. Tải lại trang rồi thử lại.",
      NOT_FOUND: "Không tìm thấy dữ liệu. Có thể dữ liệu đã bị xoá.",
      METHOD_NOT_ALLOWED: "Thao tác này không được hỗ trợ.",
      UNSUPPORTED_MEDIA_TYPE: "Định dạng dữ liệu gửi lên không được hỗ trợ.",
      INTERNAL_ERROR: "Hệ thống đang gặp lỗi. Thử lại sau ít phút.",
      NETWORK_ERROR:
        "Không kết nối được tới máy chủ. Kiểm tra mạng rồi thử lại.",
      TIMEOUT: "Máy chủ phản hồi quá lâu. Thử lại sau ít phút.",
      UNEXPECTED_RESPONSE:
        "Máy chủ trả về dữ liệu không đúng định dạng. Thử lại sau ít phút.",
    } as Record<string, string>,
  },
} as const

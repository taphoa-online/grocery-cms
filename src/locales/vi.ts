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
    /** Dòng tóm tắt dưới tiêu đề (DESIGN.md 2.2). */
    summary: (total: number, max: number, hidden: number) =>
      `${total} / ${max} danh mục · ${hidden} đang ẩn`,
    add: "Thêm danh mục",
    tableLabel: "Cây danh mục",
    emptyTitle: "Chưa có danh mục nào",
    emptyDescription:
      "Tạo danh mục đầu tiên để khách bắt đầu tìm hàng theo nhóm.",
    refreshFailed:
      "Chưa tải lại được danh sách danh mục. Đang hiển thị dữ liệu cũ.",
    /** Nút ▸/▾ của dòng gốc; trạng thái mở/đóng đọc qua aria-expanded. */
    toggleChildren: (name: string) => `Danh mục con của ${name}`,
    /** Bộ đếm "3/50" trên dòng gốc. */
    childCount: (count: number, max: number) => `${count}/${max}`,
    childCountLabel: (count: number, max: number) =>
      `${count} trên tối đa ${max} danh mục con`,
    slugPath: (slug: string) => `/${slug}`,
    hiddenByParentHint: (parentName: string) =>
      `Khách không thấy vì ${parentName} đang ẩn`,

    columns: {
      name: "Tên",
      slug: "Đường dẫn",
      visibility: "Hiển thị",
      updatedAt: "Cập nhật",
      actions: "Thao tác",
    },

    /** Badge trạng thái (DESIGN.md 2.3). */
    visibility: {
      visible: "Đang hiển thị",
      hidden: "Đang ẩn",
      "hidden-by-parent": "Ẩn theo danh mục cha",
    },

    /** Câu lỗi theo khoá của mapCategoryError (research R11, DESIGN.md 2.7). */
    errors: {
      validationFailed:
        "Dữ liệu chưa hợp lệ. Kiểm tra lại các ô được đánh dấu.",
      actionInvalid:
        "Thao tác chưa hợp lệ với dữ liệu hiện tại. Tải lại trang rồi thử lại.",
      nameDuplicated: "Tên này đã có ở một danh mục khác. Đổi tên để tiếp tục.",
      parentNotFound: "Danh mục cha này không còn nữa. Chọn danh mục khác.",
      invalidParent: "Chỉ chọn được danh mục gốc làm danh mục cha.",
      limitReached:
        "Đã đạt giới hạn số danh mục (tối đa 500 danh mục, 50 danh mục con mỗi danh mục gốc). Xoá bớt hoặc chọn danh mục cha khác.",
      orderInvalid:
        "Danh sách vừa thay đổi nên chưa sắp xếp được. Đã tải lại, hãy thử lại.",
      orderParentGone:
        "Danh mục cha vừa bị xoá nên chưa sắp xếp được. Đã tải lại danh sách.",
      inUse: "Còn danh mục con bên trong. Chuyển hoặc xoá chúng trước.",
      notFound: "Danh mục này đã bị xoá.",
      connection: "Chưa lưu được do lỗi kết nối. Thử lại sau ít phút.",
      server: "Hệ thống đang gặp lỗi nên chưa lưu được. Thử lại sau ít phút.",
      loadFailed: "Chưa tải được danh sách danh mục.",
    },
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

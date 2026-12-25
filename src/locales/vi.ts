/**
 * Toàn bộ chữ hiển thị của CMS (tiếng Việt). Component không viết chữ thẳng trong code — ESLint chặn
 * chuỗi có dấu tiếng Việt ngoài thư mục src/locales. Import qua `t` từ "@/locales".
 *
 * Giọng văn theo DESIGN.md 1.6: câu ngắn, viết hoa đầu câu, lỗi nói rõ chuyện gì xảy ra và làm gì tiếp.
 * Câu có biến viết dạng hàm.
 */
/** Câu dùng chung ở bảng lỗi theo `code` và ở từng màn hình (một nguồn duy nhất). */
const FORBIDDEN = "Tài khoản này không có quyền thực hiện thao tác."

const DISCARD = {
  title: "Bỏ thay đổi chưa lưu?",
  description: "Những gì vừa nhập sẽ mất.",
  keep: "Tiếp tục sửa",
  confirm: "Bỏ thay đổi",
}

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
    /** Tiền Việt Nam; `amount` đã có dấu phân cách. */
    vnd: (amount: string) => `${amount}đ`,
    /** Bộ đếm ký tự dưới ô nhập. */
    counter: (count: number, max: number) => `${count}/${max}`,
    counterLabel: (count: number, max: number) =>
      `Đã nhập ${count} trên tối đa ${max} ký tự`,
    pagination: {
      label: "Phân trang",
      previous: "Trước",
      next: "Sau",
      page: (page: number) => `Trang ${page}`,
    },
    /** Rời màn hình khi còn dữ liệu chưa lưu. */
    discard: DISCARD,
  },

  nav: {
    label: "Điều hướng chính",
    skipToContent: "Bỏ qua tới nội dung",
    dashboard: "Tổng quan",
    categories: "Danh mục",
    products: "Sản phẩm",
    orders: "Đơn hàng",
    pendingOrders: (count: string) => `${count} đơn chờ xác nhận`,
    account: (name: string) => `Tài khoản ${name}`,
    accountMenu: "Tài khoản",
  },

  /** Đăng nhập, phiên, tài khoản, đổi mật khẩu (DESIGN.md 2.11, specs 002). */
  auth: {
    login: {
      title: "Đăng nhập",
      email: "Email",
      password: "Mật khẩu",
      submit: "Đăng nhập",
      submitting: "Đang đăng nhập…",
    },
    notices: {
      sessionExpired: "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.",
      loggedOut: "Đã đăng xuất.",
    },
    restoring: "Đang kiểm tra đăng nhập",
    unreachable: {
      title: "Chưa kết nối được tới máy chủ.",
      description: "Kiểm tra mạng rồi thử lại.",
    },
    passwordToggle: {
      show: "Hiện mật khẩu",
      hide: "Ẩn mật khẩu",
    },
    account: {
      changePassword: "Đổi mật khẩu",
      logout: "Đăng xuất",
      loggingOut: "Đang đăng xuất…",
    },
    changePassword: {
      title: "Đổi mật khẩu",
      description:
        "Đổi xong, các thiết bị khác đang đăng nhập sẽ bị đăng xuất.",
      currentPassword: "Mật khẩu hiện tại",
      newPassword: "Mật khẩu mới",
      newPasswordHint: "Từ 8 đến 128 ký tự.",
      confirmPassword: "Nhập lại mật khẩu mới",
      submit: "Đổi mật khẩu",
      submitting: "Đang đổi…",
      success: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.",
    },
    /** Lỗi kiểm sớm phía CMS theo ô. */
    fieldErrors: {
      emailRequired: "Nhập email.",
      emailInvalid: "Email chưa đúng định dạng.",
      emailTooLong: "Email dài tối đa 254 ký tự.",
      passwordRequired: "Nhập mật khẩu.",
      currentPasswordRequired: "Nhập mật khẩu hiện tại.",
      newPasswordRequired: "Nhập mật khẩu mới.",
      confirmPasswordRequired: "Nhập lại mật khẩu mới.",
      passwordTooLong: "Mật khẩu dài tối đa 128 ký tự.",
      newPasswordTooShort: "Mật khẩu mới cần ít nhất 8 ký tự.",
      mismatch: "Mật khẩu nhập lại chưa khớp.",
      currentPasswordIncorrect: "Mật khẩu hiện tại không đúng.",
      passwordUnchanged: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      server: "Giá trị chưa hợp lệ.",
    },
    /** Banner lỗi theo khoá của mapLoginError / mapPasswordError. */
    errors: {
      invalidCredentials:
        "Email hoặc mật khẩu không đúng. Kiểm tra lại rồi đăng nhập.",
      validationFailed:
        "Dữ liệu chưa hợp lệ. Kiểm tra lại các ô được đánh dấu.",
      loginLockedUntil: (time: string) =>
        `Đăng nhập đang tạm khoá do nhập sai nhiều lần. Thử lại lúc ${time}.`,
      loginLocked:
        "Đăng nhập đang tạm khoá do nhập sai nhiều lần. Thử lại sau ít phút.",
      passwordLockedUntil: (time: string) =>
        `Đã nhập sai mật khẩu nhiều lần nên tạm khoá. Thử lại lúc ${time}.`,
      passwordLocked:
        "Đã nhập sai mật khẩu nhiều lần nên tạm khoá. Thử lại sau ít phút.",
    },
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

    addDisabledTotalLimit: "Đã đủ 500 danh mục. Xoá bớt để thêm mới.",
    added: "Đã thêm danh mục",

    /** Lý do mục bị khoá (DisabledReason). */
    disabledReasons: {
      firstInLevel: "Đã ở đầu danh sách",
      lastInLevel: "Đã ở cuối danh sách",
      onlyInLevel: "Chỉ có một danh mục ở cấp này",
      parentFull: "Đã đủ 50 danh mục con",
      hasChildren: "Còn danh mục con bên trong",
      totalLimit: "Đã đủ 500 danh mục",
      isSelf: "Không chọn chính danh mục này",
    },

    menu: {
      trigger: (name: string) => `Thao tác cho ${name}`,
      edit: "Sửa",
      addChild: "Thêm danh mục con",
      hide: "Ẩn với khách",
      show: "Hiện với khách",
      moveUp: "Chuyển lên",
      moveDown: "Chuyển xuống",
      remove: "Xoá",
    },

    /** Sắp xếp (DESIGN.md 2.5): tay nắm, thông báo cho trình đọc màn hình. */
    reorder: {
      handle: (name: string) => `Kéo để sắp xếp ${name}`,
      instructions:
        "Nhấn Space để nhấc, mũi tên lên hoặc xuống để di chuyển trong cùng cấp, Space để thả, Esc để huỷ.",
      picked: (name: string) => `Đã nhấc ${name}.`,
      over: (name: string, position: number) =>
        `${name} đang ở vị trí ${position}.`,
      canceled: (name: string) => `Đã huỷ di chuyển ${name}.`,
      rootLevel: "danh mục gốc",
      movedUp: (name: string, position: number, level: string) =>
        `Đã chuyển ${name} lên vị trí ${position} trong ${level}.`,
      movedDown: (name: string, position: number, level: string) =>
        `Đã chuyển ${name} xuống vị trí ${position} trong ${level}.`,
    },

    /** Xoá (DESIGN.md 2.8). */
    remove: {
      confirmTitle: (name: string) => `Xoá danh mục ${name}?`,
      confirmDescription: "Xoá vĩnh viễn, không khôi phục được.",
      confirm: "Xoá danh mục",
      deleting: "Đang xoá…",
      deleted: "Đã xoá danh mục",
    },

    /** Ẩn / hiện (DESIGN.md 2.6, 2.7). */
    visibilityChange: {
      confirmTitle: (name: string) => `Ẩn ${name} với khách?`,
      confirmDescription: (count: number) =>
        `${count} danh mục con bên trong cũng sẽ không hiện với khách.`,
      confirm: "Ẩn danh mục",
      hidden: (name: string) => `Đã ẩn ${name} với khách`,
      shown: (name: string) => `Đã hiện ${name} với khách`,
      alreadyHidden: (name: string) => `${name} đã được ẩn.`,
      alreadyShown: (name: string) => `${name} đã được hiện.`,
      changed: (name: string) =>
        `${name} vừa được người khác thay đổi. Kiểm tra lại rồi thao tác lần nữa.`,
    },

    form: {
      titleCreate: "Thêm danh mục",
      titleCreateChild: "Thêm danh mục con",
      description:
        "Đường dẫn được tạo tự động từ tên. Danh mục mới hiện với khách ngay sau khi thêm.",
      name: "Tên",
      descriptionField: "Mô tả",
      descriptionHint: "Không bắt buộc. Có thể xuống dòng.",
      parent: "Danh mục cha",
      parentNone: "Không có (danh mục gốc)",
      parentHint: "Chỉ danh mục gốc mới chứa được danh mục con.",
      parentFullOption: (name: string, max: number) => `${name} (đã đủ ${max})`,
      save: "Lưu",
      saving: "Đang lưu…",
      titleEdit: "Sửa danh mục",
      descriptionEdit: "Sửa tên, danh mục cha, mô tả hoặc trạng thái hiển thị.",
      saveEdit: "Lưu thay đổi",
      saved: "Đã lưu thay đổi",
      slug: (slug: string) => `Đường dẫn: /${slug} (không đổi khi đổi tên)`,
      visible: "Hiển thị với khách",
      visibleOn: "Bật",
      visibleOff: "Tắt",
      parentLocked: (count: number) =>
        `Danh mục đang có ${count} danh mục con nên phải là danh mục gốc.`,
      conflict: "Danh mục này vừa được người khác thay đổi.",
      conflictHint:
        "Dữ liệu bạn đang nhập vẫn giữ nguyên. Tải bản mới nhất để xem thay đổi rồi lưu lại.",
      loadLatest: "Tải bản mới nhất",
      loadingLatest: "Đang tải…",
      latestLoaded: "Đã tải bản mới nhất.",
      changedFields: (fields: string) =>
        `Các trường đã khác so với bản bạn đang nhập: ${fields}.`,
      latestSame: "Bản mới nhất giống với dữ liệu bạn đang nhập.",
      loadLatestFailed: "Chưa tải được bản mới nhất. Thử lại sau ít phút.",
      fieldLabels: {
        name: "Tên",
        description: "Mô tả",
        parentId: "Danh mục cha",
        visible: "Hiển thị với khách",
      },
      listSeparator: ", ",
      fieldErrors: {
        required: "Nhập tên danh mục.",
        tooLong: (max: number) => `Tối đa ${max} ký tự. Rút gọn để lưu.`,
        duplicated: "Tên này đã có ở một danh mục khác. Đổi tên để tiếp tục.",
        parentNotFound: "Danh mục cha này không còn nữa. Chọn danh mục khác.",
        invalidParent: "Chỉ chọn được danh mục gốc làm danh mục cha.",
        server: "Giá trị chưa hợp lệ.",
      },
      discard: {
        ...DISCARD,
        description: "Những gì vừa nhập trong khung này sẽ mất.",
      },
    },

    columns: {
      order: "Sắp xếp",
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
      inUse:
        "Còn danh mục con hoặc sản phẩm bên trong. Chuyển hoặc xoá chúng trước.",
      notFound: "Danh mục này đã bị xoá.",
      connection: "Chưa lưu được do lỗi kết nối. Thử lại sau ít phút.",
      server: "Hệ thống đang gặp lỗi nên chưa lưu được. Thử lại sau ít phút.",
      loadFailed: "Chưa tải được danh sách danh mục.",
      forbidden: FORBIDDEN,
    },
  },

  products: {
    title: "Sản phẩm",
    summary: (total: string) => `${total} sản phẩm`,
    summaryFiltered: (total: string) => `${total} sản phẩm khớp bộ lọc`,
    range: (from: string, to: string, total: string) =>
      `${from}–${to} trong ${total}`,
    add: "Thêm sản phẩm",
    tableLabel: "Danh sách sản phẩm",
    emptyTitle: "Chưa có sản phẩm nào",
    emptyDescription: "Thêm sản phẩm đầu tiên để khách bắt đầu mua hàng.",
    noMatchTitle: "Không tìm thấy sản phẩm nào",
    noMatchDescription: "Thử từ khoá khác hoặc bỏ bớt bộ lọc.",
    refreshFailed:
      "Chưa tải lại được danh sách sản phẩm. Đang hiển thị dữ liệu cũ.",
    pricePerUnit: (price: string, unit: string) => `${price} / ${unit}`,
    outOfStock: "Hết hàng",
    visibility: {
      visible: "Đang hiển thị",
      hidden: "Đang ẩn",
      "hidden-by-category": "Ẩn theo danh mục",
    },
    hiddenByCategoryHint: (name: string) =>
      `Khách không thấy vì danh mục ${name} đang ẩn`,
    /** Lựa chọn danh mục: con thụt vào dưới gốc. */
    categoryOption: (name: string, depth: 0 | 1, hidden: boolean) =>
      `${depth === 1 ? "\u00A0\u00A0\u00A0\u00A0" : ""}${name}${hidden ? " (đang ẩn)" : ""}`,
    columns: {
      image: "Ảnh",
      name: "Tên",
      category: "Danh mục",
      price: "Giá",
      stock: "Tồn",
      visibility: "Hiển thị",
      updatedAt: "Cập nhật",
      actions: "Thao tác",
    },
    filters: {
      search: "Tìm theo tên, SKU, mã vạch",
      category: "Lọc theo danh mục",
      allCategories: "Mọi danh mục",
      categoryUnknown: "Danh mục đã chọn",
      categoryGone: "Danh mục không còn",
      categoryMissing:
        "Danh mục đang lọc không còn nữa. Chọn danh mục khác hoặc xoá bộ lọc.",
      categoriesFailed:
        "Chưa tải được danh mục nên chưa lọc theo danh mục được.",
      status: "Lọc theo trạng thái",
      statuses: {
        all: "Bật và tắt hiển thị",
        visible: "Đang bật hiển thị",
        hidden: "Đang tắt hiển thị",
      },
      clear: "Xoá bộ lọc",
    },

    backToList: "Quay lại danh sách",
    added: "Đã thêm sản phẩm",
    gone: {
      title: "Không còn sản phẩm này",
      description: "Người khác có thể vừa xoá nó.",
    },
    noCategory: {
      title: "Cần có danh mục trước",
      description:
        "Mỗi sản phẩm phải thuộc một danh mục. Tạo danh mục đầu tiên rồi quay lại thêm sản phẩm.",
      action: "Tới trang Danh mục",
    },

    menu: {
      trigger: (name: string) => `Thao tác cho ${name}`,
      edit: "Sửa",
      hide: "Ẩn với khách",
      show: "Hiện với khách",
      remove: "Xoá",
    },

    quantityWithUnit: (quantity: string, unit: string) => `${quantity} ${unit}`,
    savedImmediately: "Lưu ngay khi thay đổi",

    /** Chỉnh tồn kho. */
    stock: {
      cardTitle: "Tồn kho",
      title: "Chỉnh tồn kho",
      updatedAt: "Cập nhật",
      current: (quantity: string, unit: string) =>
        `Hiện có: ${quantity} ${unit}`,
      quantity: "Số tồn mới",
      hint: "Nhập tổng số đang có, không phải số nhập thêm.",
      save: "Lưu tồn kho",
      saved: "Đã cập nhật tồn kho",
      changed: (quantity: string) =>
        `Số tồn vừa đổi thành ${quantity}. Kiểm tra rồi lưu lại.`,
      readFailed:
        "Số tồn vừa được người khác đổi nhưng chưa đọc được số mới nhất.",
    },

    /** Ảnh sản phẩm. */
    images: {
      title: (count: number, max: number) => `Ảnh sản phẩm ${count}/${max}`,
      gridLabel: "Ảnh của sản phẩm",
      add: "Thêm ảnh",
      rules: "JPEG, PNG hoặc WebP, tối đa 5MB mỗi ảnh.",
      empty: "Chưa có ảnh nào.",
      full: (max: number) => `Đã đủ ${max} ảnh. Gỡ bớt để thêm ảnh khác.`,
      cover: "Ảnh đại diện",
      position: (n: number) => `Ảnh ${n}`,
      alt: (n: number, product: string) => `Ảnh ${n} của ${product}`,
      locked: {
        first: "Đã ở đầu",
        last: "Đã ở cuối",
        busy: "Chờ thao tác ảnh đang chạy xong",
      },
      menu: {
        trigger: (name: string) => `Thao tác cho ${name}`,
        makeCover: "Đặt làm ảnh đại diện",
        moveForward: "Chuyển lên trước",
        moveBack: "Chuyển ra sau",
        remove: "Gỡ ảnh",
      },
      reorder: {
        handle: (name: string) => `Kéo để sắp xếp ${name}`,
        instructions:
          "Nhấn Space để nhấc, các phím mũi tên để di chuyển, Space để thả, Esc để huỷ.",
        picked: (name: string) => `Đã nhấc ${name}.`,
        over: (name: string, position: number) =>
          `${name} đang ở vị trí ${position}.`,
        canceled: (name: string) => `Đã huỷ di chuyển ${name}.`,
        moved: (from: number, to: number) =>
          to === 1
            ? `Đã chuyển ảnh ${from} lên đầu, làm ảnh đại diện.`
            : `Đã chuyển ảnh ${from} tới vị trí ${to}.`,
      },
      remove: {
        title: "Gỡ ảnh này?",
        description: "Ảnh sẽ bị xoá, không khôi phục được.",
        confirm: "Gỡ ảnh",
        removing: "Đang gỡ…",
        done: "Đã gỡ ảnh",
      },
      uploadList: "Tệp đang tải lên",
      announce: (fileName: string, status: string) => `${fileName}: ${status}`,
      actionFor: (action: string, fileName: string) => `${action} ${fileName}`,
      recheck: "Kiểm tra lại",
      dismiss: "Bỏ qua",
      readFailed:
        "Chưa kiểm tra được ảnh trên máy chủ nên chưa tải lại. Thử lại sau ít phút.",
      status: {
        queued: "Đang chờ",
        uploading: "Đang tải lên",
        uploadingPercent: (percent: number) => `Đang tải lên ${percent}%`,
        saved: "Đã tải lên",
        uncertain:
          "Chưa nhận được kết quả nên chưa biết ảnh đã lưu chưa. Kiểm tra lại trước khi tải tiếp.",
      },
      /** Vì sao một tệp chưa được tải lên (UploadReason). */
      reasons: {
        tooLarge: "Tệp lớn hơn 5MB. Chọn ảnh nhỏ hơn.",
        empty: "Tệp rỗng, không có nội dung.",
        wrongType: "Chỉ nhận ảnh JPEG, PNG hoặc WebP.",
        noSlot: "Không tải vì đã đủ 8 ảnh.",
        invalidImage: "Tệp không phải ảnh hợp lệ. Chọn tệp khác.",
        limitReached: "Sản phẩm đã đủ 8 ảnh nên chưa lưu ảnh này.",
        storeUnavailable:
          "Kho ảnh tạm không truy cập được. Thử lại sau ít phút.",
        productGone: "Sản phẩm này đã bị xoá.",
        forbidden: FORBIDDEN,
        connection: "Mất kết nối, ảnh chưa được lưu.",
        server: "Hệ thống đang gặp lỗi, ảnh chưa được lưu.",
        maybeSaved:
          "Ảnh có thể đã được lưu. Xem lại các ảnh ở trên trước khi tải lại.",
        stopped: "Chưa tải vì tệp trước gặp lỗi.",
      },
    },

    /** Xoá sản phẩm. */
    remove: {
      confirmTitle: (name: string) => `Xoá sản phẩm ${name}?`,
      permanent: (images: number) =>
        images > 0
          ? `Xoá vĩnh viễn cùng ${images} ảnh, không khôi phục được.`
          : "Xoá vĩnh viễn, không khôi phục được.",
      stockLeft: (quantity: string) => `Còn ${quantity} trong kho.`,
      hideInstead: "Muốn tạm ngừng bán, chọn Ẩn với khách.",
      confirm: "Xoá sản phẩm",
      deleting: "Đang xoá…",
      deleted: "Đã xoá sản phẩm",
    },

    /** Ẩn / hiện từ menu dòng. */
    visibilityChange: {
      hidden: (name: string) => `Đã ẩn ${name} với khách`,
      shown: (name: string) => `Đã hiện ${name} với khách`,
      alreadyHidden: (name: string) => `${name} đã được ẩn.`,
      alreadyShown: (name: string) => `${name} đã được hiện.`,
      changed: (name: string) =>
        `${name} vừa được người khác thay đổi. Kiểm tra lại rồi thao tác lần nữa.`,
    },

    form: {
      titleCreate: "Thêm sản phẩm",
      titleEdit: "Sửa sản phẩm",
      saveCreate: "Thêm sản phẩm",
      saveEdit: "Lưu thay đổi",
      saving: "Đang lưu…",
      saved: "Đã lưu thay đổi",
      info: "Thông tin",
      currency: "đ",
      categoryPlaceholder: "Chọn danh mục",
      unitHint: "Ví dụ: lon, gói, kg.",
      stockHint: "Để trống nếu chưa có hàng.",
      skuHint: "Để trống để hệ thống tự tạo mã.",
      barcodeHint: "8 đến 14 chữ số in dưới mã vạch.",
      descriptionHint: "Không bắt buộc. Có thể xuống dòng.",
      visibleOn: "Bật",
      visibleOff: "Tắt",
      slug: (slug: string) => `Đường dẫn: /${slug}`,
      slugHint: "Đường dẫn không đổi khi đổi tên.",
      imagesAfterCreate: "Thêm ảnh sau khi tạo sản phẩm.",
      categoriesFailed: "Chưa tải được danh mục nên chưa nhập được sản phẩm.",
      conflict: "Sản phẩm này vừa được người khác thay đổi.",
      conflictHint:
        "Dữ liệu bạn đang nhập vẫn giữ nguyên. Tải bản mới nhất để xem thay đổi rồi lưu lại.",
      loadLatest: "Tải bản mới nhất",
      loadingLatest: "Đang tải…",
      latestLoaded: "Đã tải bản mới nhất.",
      changedFields: (fields: string) =>
        `Các trường đã khác so với bản bạn đang nhập: ${fields}.`,
      latestSame: "Bản mới nhất giống với dữ liệu bạn đang nhập.",
      loadLatestFailed: "Chưa tải được bản mới nhất. Thử lại sau ít phút.",
      leaveUploads: "Ảnh chưa tải lên xong sẽ bị dừng.",
      leaveBoth:
        "Những gì vừa nhập sẽ mất và ảnh chưa tải lên xong sẽ bị dừng.",
      listSeparator: ", ",
      fieldLabels: {
        name: "Tên",
        categoryId: "Danh mục",
        unit: "Đơn vị bán",
        price: "Giá bán",
        stock: "Tồn ban đầu",
        sku: "SKU",
        barcode: "Mã vạch",
        brand: "Thương hiệu",
        description: "Mô tả",
        visible: "Hiển thị với khách",
      },
      fieldErrors: {
        required: {
          name: "Nhập tên sản phẩm.",
          categoryId: "Chọn danh mục.",
          unit: "Nhập đơn vị bán.",
          price: "Nhập giá bán.",
          stock: "Nhập số tồn.",
          sku: "Nhập SKU. Chỉ để trống được khi thêm mới.",
          barcode: "Nhập mã vạch.",
          brand: "Nhập thương hiệu.",
          description: "Nhập mô tả.",
          visible: "Chọn trạng thái hiển thị.",
          quantity: "Nhập số tồn mới.",
        } satisfies Record<string, string>,
        tooLong: (max: string) => `Tối đa ${max} ký tự. Rút gọn để lưu.`,
        min: (min: string) => `Thấp nhất là ${min}.`,
        max: (max: string) => `Cao nhất là ${max}.`,
        invalidFormat: {
          price: "Nhập số nguyên, ví dụ 10.000.",
          stock: "Nhập số nguyên từ 0 trở lên.",
          quantity: "Nhập số nguyên từ 0 trở lên.",
          sku: "Chỉ dùng chữ không dấu, số và các dấu . _ -",
          barcode: "Mã vạch gồm 8 đến 14 chữ số.",
        } as Partial<Record<string, string>>,
        duplicated: {
          name: "Tên này đã có ở một sản phẩm khác. Đổi tên để tiếp tục.",
          sku: "SKU này đã có ở một sản phẩm khác. Đổi SKU để tiếp tục.",
          barcode: "Mã vạch này đã có ở một sản phẩm khác. Kiểm tra lại.",
        } as Partial<Record<string, string>>,
        categoryNotFound: "Danh mục này không còn nữa. Chọn danh mục khác.",
        server: "Giá trị chưa hợp lệ.",
      },
    },

    /** Câu lỗi theo khoá của mapProductError. */
    errors: {
      validationFailed:
        "Dữ liệu chưa hợp lệ. Kiểm tra lại các ô được đánh dấu.",
      actionInvalid:
        "Thao tác chưa hợp lệ với dữ liệu hiện tại. Tải lại trang rồi thử lại.",
      nameDuplicated:
        "Tên này đã có ở một sản phẩm khác. Mở trang sửa để đổi tên.",
      skuDuplicated:
        "SKU này đã có ở một sản phẩm khác. Mở trang sửa để đổi SKU.",
      barcodeDuplicated:
        "Mã vạch này đã có ở một sản phẩm khác. Mở trang sửa để đổi mã vạch.",
      categoryNotFound:
        "Danh mục của sản phẩm không còn nữa. Mở trang sửa để chọn danh mục khác.",
      notFound: "Sản phẩm này đã bị xoá.",
      inUse:
        "Sản phẩm đã có trong đơn hàng nên không xoá được. Muốn ngừng bán, chọn Ẩn với khách.",
      inUseHidden:
        "Sản phẩm đã có trong đơn hàng nên không xoá được. Sản phẩm đang ẩn, khách không thấy.",
      orderInvalid:
        "Ảnh vừa thay đổi nên chưa sắp xếp được. Đã tải lại, hãy thử lại.",
      imageNotFound: "Ảnh này đã được gỡ trước đó.",
      connection: "Chưa lưu được do lỗi kết nối. Thử lại sau ít phút.",
      createUncertain:
        "Chưa nhận được phản hồi nên không chắc sản phẩm đã được tạo. Kiểm tra danh sách trước khi thử lại.",
      server: "Hệ thống đang gặp lỗi nên chưa lưu được. Thử lại sau ít phút.",
      loadFailed: "Chưa tải được dữ liệu sản phẩm.",
      forbidden: FORBIDDEN,
    },
  },

  /** Đơn hàng (DESIGN.md 2.13). */
  orders: {
    title: "Đơn hàng",
    summary: (total: string) => `${total} đơn hàng`,
    summaryFiltered: (total: string) => `${total} đơn hàng khớp bộ lọc`,
    range: (from: string, to: string, total: string) =>
      `${from}–${to} trong ${total}`,
    tableLabel: "Danh sách đơn hàng",
    emptyTitle: "Chưa có đơn hàng nào",
    emptyDescription: "Đơn khách đặt trên trang bán hàng sẽ hiện ở đây.",
    noMatchTitle: "Không tìm thấy đơn hàng nào",
    noMatchDescription: "Thử từ khoá khác hoặc bỏ bớt bộ lọc.",
    refreshFailed: "Chưa tải lại được đơn hàng. Đang hiển thị dữ liệu cũ.",
    backToList: "Quay lại danh sách",
    unknown: "Không rõ",
    columns: {
      code: "Mã đơn",
      customer: "Khách",
      total: "Tổng tiền",
      payment: "Thanh toán",
      status: "Trạng thái",
      createdAt: "Đặt lúc",
    },
    filters: {
      search: "Tìm mã đơn, số điện thoại, tên",
      view: "Lọc theo trạng thái",
      views: {
        all: "Mọi đơn",
        pending: "Chờ xác nhận",
        confirmed: "Đã xác nhận",
        shipping: "Đang giao",
        completed: "Hoàn thành",
        cancelled: "Đã huỷ",
        refund: "Cần hoàn tiền",
      },
      from: "Từ ngày",
      to: "Đến ngày",
      invalidRange: "Từ ngày đang sau đến ngày. Chọn lại để thấy đơn hàng.",
      clear: "Xoá bộ lọc",
    },
    statuses: {
      PENDING: "Chờ xác nhận",
      CONFIRMED: "Đã xác nhận",
      SHIPPING: "Đang giao",
      COMPLETED: "Hoàn thành",
      CANCELLED: "Đã huỷ",
    },
    needsRefund: "Cần hoàn tiền",
    paymentMethods: {
      COD: "Tiền mặt khi nhận",
      BANK_TRANSFER: "Chuyển khoản",
    },
    collectOnDelivery: "Thu khi giao",
    paymentStatuses: {
      PENDING: "Chưa nhận tiền",
      SUCCEEDED: "Đã nhận tiền",
      FAILED: "Không thu tiền",
      REFUNDED: "Đã hoàn tiền",
    },
    dueAt: (time: string) => `Hạn ${time}`,
    overdue: "Quá hạn, sắp tự huỷ",
    detail: {
      title: (code: string) => `Đơn ${code}`,
      loadingTitle: "Chi tiết đơn hàng",
      placedAt: (time: string) => `Đặt lúc ${time}`,
      items: "Món đã đặt",
      itemsNote: "Tên và giá theo lúc đặt.",
      unitPrice: (price: string, quantity: string, unit: string) =>
        `${price} × ${quantity} ${unit}`,
      subtotal: "Tiền hàng",
      discount: "Giảm giá",
      shippingFee: "Phí giao hàng",
      grandTotal: "Tổng cộng",
      recipient: "Người nhận",
      note: "Ghi chú của khách",
      payment: "Thanh toán",
      amount: "Số tiền",
      reference: "Mã giao dịch",
      paidAt: "Nhận tiền lúc",
      refundedAt: "Hoàn tiền lúc",
      refundBanner: (amount: string) =>
        `Đơn đã huỷ nhưng cửa hàng đang giữ ${amount} của khách. Chuyển trả rồi ghi nhận.`,
    },
    history: {
      title: "Lịch sử",
      events: {
        PLACED: "Đặt hàng",
        CONFIRMED: "Xác nhận đơn",
        PAYMENT_RECEIVED: "Nhận tiền",
        SHIPPED: "Bắt đầu giao",
        COMPLETED: "Hoàn thành",
        CANCELLED: "Huỷ đơn",
        REFUNDED: "Hoàn tiền",
      },
      actors: {
        CUSTOMER: "Khách",
        ADMIN: "Quản trị viên",
        SYSTEM: "Hệ thống",
      },
      note: "Ghi chú",
      noteLabels: {
        CANCELLED: "Lý do",
        PAYMENT_RECEIVED: "Mã giao dịch",
        REFUNDED: "Mã giao dịch",
      },
    },
    /** `done` cũng hiện khi đơn đã ở đúng trạng thái đó từ trước. */
    actions: {
      CONFIRM: {
        button: "Xác nhận đơn",
        title: (code: string) => `Xác nhận đơn ${code}?`,
        done: "Đã xác nhận đơn",
      },
      SHIP: {
        button: "Bắt đầu giao",
        title: (code: string) => `Bắt đầu giao đơn ${code}?`,
        done: "Đơn đang được giao",
      },
      COMPLETE: {
        button: "Hoàn thành",
        title: (code: string) => `Hoàn thành đơn ${code}?`,
        done: "Đơn đã hoàn thành",
      },
      CANCEL: {
        button: "Huỷ đơn",
        title: (code: string) => `Huỷ đơn ${code}?`,
        done: "Đã huỷ đơn",
      },
      RECEIVE_PAYMENT: {
        button: "Đã nhận tiền",
        title: (code: string) => `Đã nhận tiền của đơn ${code}?`,
        done: "Đã ghi nhận tiền chuyển khoản",
      },
      REFUND: {
        button: "Đã hoàn tiền",
        title: (code: string) => `Đã hoàn tiền đơn ${code}?`,
        done: "Đã ghi nhận hoàn tiền",
      },
    },
    dialog: {
      sending: "Đang gửi…",
      checking: "Đang kiểm tra…",
      customer: (name: string, amount: string) => `${name} · ${amount}`,
      shipTo: (name: string, address: string) =>
        `Giao cho ${name}, ${address}.`,
      collected: (amount: string) => `Đồng thời ghi nhận đã thu ${amount}.`,
      alreadyPaid: "Khách đã chuyển khoản từ trước.",
      stockReturned: "Hàng trong đơn được cộng lại vào kho.",
      refundNeeded: (amount: string) => `Cần hoàn ${amount} cho khách.`,
      checkAmount: (amount: string) =>
        `Kiểm tra tài khoản đã nhận đúng ${amount}.`,
      wrongAmount:
        "Khách chuyển thiếu hoặc thừa thì chưa ghi nhận, liên hệ khách trước.",
      staysCancelled: "Đơn vẫn huỷ và chuyển sang cần hoàn tiền.",
      refundAmount: (amount: string) => `Số tiền trả khách: ${amount}.`,
      recordOnly: "Chỉ ghi nhận, hệ thống không tự chuyển tiền.",
      irreversible: "Không quay lại được sau khi thực hiện.",
      fields: { reason: "Lý do huỷ", reference: "Mã giao dịch" },
      hints: {
        reason: "Khách không thấy lý do này.",
        reference: "Không bắt buộc.",
      },
      conflict: "Đơn vừa được cập nhật. Kiểm tra rồi thao tác lại.",
      notDone: "Chưa thực hiện được do lỗi kết nối. Thử lại.",
      unknownResult:
        "Chưa rõ kết quả vì mất kết nối. Kiểm tra lại trước khi thao tác tiếp.",
      checkAgain: "Kiểm tra lại",
      changedTo: (status: string) =>
        `Đơn vừa được cập nhật nên không thực hiện được. Trạng thái hiện tại: ${status}.`,
    },
    fieldErrors: {
      required: {
        reason: "Nhập lý do huỷ.",
        reference: "Nhập mã giao dịch.",
      },
      tooLong: (max: string) => `Tối đa ${max} ký tự. Rút gọn để tiếp tục.`,
      server: "Giá trị chưa hợp lệ.",
    },
    gone: {
      title: "Không tìm thấy đơn hàng",
      description: "Kiểm tra lại đường dẫn hoặc tìm đơn trong danh sách.",
    },
    errors: {
      loadFailed: "Chưa tải được đơn hàng.",
      forbidden: FORBIDDEN,
      actionInvalid:
        "Thao tác chưa hợp lệ với dữ liệu hiện tại. Tải lại trang rồi thử lại.",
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
      AUTH_FORBIDDEN: FORBIDDEN,
      NETWORK_ERROR:
        "Không kết nối được tới máy chủ. Kiểm tra mạng rồi thử lại.",
      TIMEOUT: "Máy chủ phản hồi quá lâu. Thử lại sau ít phút.",
      UNEXPECTED_RESPONSE:
        "Máy chủ trả về dữ liệu không đúng định dạng. Thử lại sau ít phút.",
    } as Record<string, string>,
  },
} as const

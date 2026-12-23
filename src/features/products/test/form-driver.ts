import { screen } from "@testing-library/react"

import { t } from "@/locales"

const labels = t.products.form.fieldLabels

/** Nhãn ô có thêm dấu sao khi bắt buộc nên so phần đầu nhãn. */
const startsWith = (label: string) => (name: string) =>
  name.replace(/\s*\*$/, "") === label

export const textField = (field: keyof typeof labels) =>
  screen.getByRole<HTMLInputElement>("textbox", {
    name: startsWith(labels[field]),
  })
export const categoryField = () =>
  screen.getByRole<HTMLSelectElement>("combobox", {
    name: startsWith(labels.categoryId),
  })
export const visibleSwitch = () =>
  screen.getByRole("switch", { name: new RegExp(labels.visible) })
export const button = (name: string) => screen.getByRole("button", { name })
export const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name })

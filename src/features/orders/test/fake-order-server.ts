import { http, HttpResponse } from "msw"

import { problem } from "@/features/categories/test/render-page"
import { API, server } from "@/test/msw-server"

import type {
  ActionRequest,
  AdminOrder,
  OrderStatus,
  PaymentStatus,
} from "../lib/types"
import { allowedActionsOf, makeOrder, toListItem } from "./order-fixtures"

export const ORDERS_URL = `${API}/admin/orders`

type Hook<A extends unknown[]> = (
  ...args: A
) => Response | undefined | Promise<Response | undefined>

export type FakeOrderOptions = {
  onList?: Hook<[URLSearchParams, number]>
  onCount?: Hook<[number]>
  onGet?: Hook<[number]>
  /** Trước khi ghi; trả Response để giả lỗi. `n` = số lần gọi (từ 1). */
  onPut?: Hook<[number]>
  /** SAU khi đã ghi: giả mất phản hồi mà máy chủ vẫn làm xong. */
  afterPut?: Hook<[number]>
}

/** Máy chủ đơn hàng giả có trạng thái: kiểm `version` rồi tới trạng thái cho phép, như backend 006. */
export function fakeOrderServer(
  initial: AdminOrder[],
  options: FakeOrderOptions = {}
) {
  const state = {
    orders: structuredClone(initial),
    lists: [] as URLSearchParams[],
    counts: 0,
    gets: 0,
    puts: [] as Array<{ id: number } & Record<string, unknown>>,
  }
  const find = (id: unknown) => state.orders.find((o) => o.id === Number(id))
  const notFound = () => problem(404, "ORDER_NOT_FOUND", "trace-404")

  /** Đổi đơn như có người khác vừa thao tác. */
  function change(id: number, status: OrderStatus, payment?: PaymentStatus) {
    const order = find(id)!
    order.status = status
    if (payment) order.payment.status = payment
    order.version += 1
    const { payment: pay } = order
    order.needsRefund = status === "CANCELLED" && pay.status === "SUCCEEDED"
    order.allowedActions = allowedActionsOf(status, pay.method, pay.status)
  }

  async function put(
    id: number,
    target: ActionRequest["target"],
    body: Record<string, unknown>
  ) {
    state.puts.push({ id, target, ...body })
    const n = state.puts.length
    const failure = await options.onPut?.(n)
    if (failure) return failure
    const order = find(id)
    if (!order) return notFound()
    if (order.version !== body.version)
      return problem(409, "ORDER_VERSION_CONFLICT", "trace-409")
    const wanted = {
      CONFIRMED: "CONFIRM",
      SHIPPING: "SHIP",
      COMPLETED: "COMPLETE",
      CANCELLED: "CANCEL",
      SUCCEEDED: "RECEIVE_PAYMENT",
      REFUNDED: "REFUND",
    }[body.status as string]
    if (!order.allowedActions.some((a) => a === wanted))
      return problem(409, "ORDER_INVALID_TRANSITION", "trace-409")
    if (target === "status") {
      const next = body.status as OrderStatus
      const pending = order.payment.status === "PENDING"
      change(
        id,
        next,
        next === "COMPLETED"
          ? "SUCCEEDED"
          : next === "CANCELLED" && pending
            ? "FAILED"
            : undefined
      )
    } else {
      change(
        id,
        order.status === "PENDING" ? "CONFIRMED" : order.status,
        body.status as PaymentStatus
      )
      if (body.status === "SUCCEEDED")
        order.payment.reference = body.reference as string | null
    }
    return (await options.afterPut?.(n)) ?? HttpResponse.json(order)
  }

  server.use(
    http.get(ORDERS_URL, async ({ request }) => {
      const query = new URL(request.url).searchParams
      const status = query.get("status")
      const isCount = query.get("size") === "1"
      let failure: Response | undefined
      if (isCount) {
        state.counts += 1
        failure = await options.onCount?.(state.counts)
      } else {
        state.lists.push(query)
        failure = await options.onList?.(query, state.lists.length)
      }
      if (failure) return failure
      const q = (query.get("q") ?? "").toLowerCase()
      const payment = query.get("paymentStatus")
      const matched = state.orders.filter(
        (o) =>
          (!q ||
            `${o.code} ${o.phone} ${o.recipientName}`
              .toLowerCase()
              .includes(q)) &&
          (!status || o.status === status) &&
          (!payment || o.payment.status === payment)
      )
      const page = Number(query.get("page") ?? 1)
      const size = Number(query.get("size") ?? 20)
      return HttpResponse.json({
        items: matched.slice((page - 1) * size, page * size).map(toListItem),
        page,
        size,
        totalItems: matched.length,
        totalPages: Math.ceil(matched.length / size),
      })
    }),
    http.get(`${ORDERS_URL}/:id`, async ({ params }) => {
      state.gets += 1
      const failure = await options.onGet?.(state.gets)
      if (failure) return failure
      const order = find(params.id)
      return order ? HttpResponse.json(order) : notFound()
    }),
    http.put(`${ORDERS_URL}/:id/:target`, async ({ params, request }) =>
      put(
        Number(params.id),
        params.target as ActionRequest["target"],
        (await request.json()) as Record<string, unknown>
      )
    )
  )
  return { state, change }
}

export const manyOrders = (n: number) =>
  Array.from({ length: n }, (_, i) => makeOrder({ id: n - i }))

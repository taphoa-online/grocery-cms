import { lazy, Suspense, useState, type ReactNode } from "react"
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query"

import { createQueryClient } from "@/app/query-client"

// Devtools chỉ nạp khi chạy dev (không vào bản build, không hiện trong test).
const showDevtools = import.meta.env.DEV && import.meta.env.MODE !== "test"
const ReactQueryDevtools = showDevtools
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((m) => ({
        default: m.ReactQueryDevtools,
      }))
    )
  : null

export function Providers({
  children,
  client,
}: {
  children: ReactNode
  /** Test truyền client riêng để mỗi test có cache sạch. */
  client?: QueryClient
}) {
  const [queryClient] = useState(() => client ?? createQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {ReactQueryDevtools && (
        <Suspense fallback={null}>
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </Suspense>
      )}
    </QueryClientProvider>
  )
}

import { createBrowserRouter } from "react-router"
import { RouterProvider } from "react-router/dom"

import { authSession, queryClient } from "@/app/auth"
import { Providers } from "@/app/providers"
import { routes } from "@/app/routes"
import { AuthGate } from "@/features/auth/components/auth-gate"

const router = createBrowserRouter(routes)

export function App() {
  return (
    <Providers client={queryClient} authSession={authSession}>
      <AuthGate>
        <RouterProvider router={router} />
      </AuthGate>
    </Providers>
  )
}

export default App

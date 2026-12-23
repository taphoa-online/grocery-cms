import { createBrowserRouter } from "react-router"
import { RouterProvider } from "react-router/dom"

import { authSession, queryClient } from "@/app/auth"
import { Providers } from "@/app/providers"
import { routes } from "@/app/routes"

const router = createBrowserRouter(routes)

export function App() {
  return (
    <Providers client={queryClient} authSession={authSession}>
      <RouterProvider router={router} />
    </Providers>
  )
}

export default App

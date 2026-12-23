import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { startAuth } from "./app/auth"
import App from "./App.tsx"

startAuth()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

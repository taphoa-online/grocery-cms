import { ArrowLeft } from "lucide-react"
import { Link } from "react-router"

import { paths } from "@/app/paths"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { t } from "@/locales"

export function NotFoundPage() {
  return (
    <>
      <PageHeader
        title={t.notFound.title}
        description={t.notFound.description}
      />
      <Button asChild variant="secondary">
        <Link to={paths.dashboard}>
          <ArrowLeft aria-hidden />
          {t.notFound.backHome}
        </Link>
      </Button>
    </>
  )
}

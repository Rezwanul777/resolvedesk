import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageShell } from "@/components/ui/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex flex-col items-start gap-3 p-8">
          <p className="text-sm font-semibold text-muted-foreground">Error 404</p>
          <h1 className="text-[28px] font-bold leading-tight">We could not find this page</h1>
          <p className="text-[15px] text-muted-foreground">The address may be wrong, or the page may have moved.</p>
          <Button asChild><Link href="/">Go to home</Link></Button>
        </CardContent>
      </Card>
    </PageShell>
  );
}

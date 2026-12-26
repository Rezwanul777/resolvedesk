import Link from "next/link";

import AccountProfile from "@/components/shared-dashboard/AccountProfile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function AccountPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <AccountProfile
        title="Your account"
        description="Your account details and profile photo."
      />
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 className="font-bold">Password</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Reset your password using the secure email verification flow.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/forgot-password">Reset password</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
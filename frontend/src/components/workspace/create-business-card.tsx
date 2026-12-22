"use client";

import { useRouter } from "next/navigation";

import { Card, CardContent } from "@/components/ui/card";
import { CreateBusinessForm } from "@/components/workspace/create-business-form";
import { useRequireUser } from "@/hooks/use-require-user";

//Owner's create-business screen

// Self-service: a signed-in person creates their own business and becomes its Manager. */
export function CreateBusinessCard() {
  const router = useRouter();
  const { user, isPending } = useRequireUser();

  if (isPending || !user) {
    return <div className="h-64 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-[30px] font-bold leading-tight">Create your business</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          You will be the Manager. Customers reach you through your own link.
        </p>
      </div>
      <Card>
        <CardContent className="p-6">
          <CreateBusinessForm
            mode="self"
            onCreated={(workspace) => router.push(`/b/${workspace.slug}`)}
            onCancel={() => router.push("/businesses")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
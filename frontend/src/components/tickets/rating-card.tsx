"use client";

import { useState } from "react";
import { Loader2, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRateTicket } from "@/hooks/use-tickets";
import { cn } from "@/lib/utils";
import type { TicketRating } from "@/types/ticket";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-5", n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Shown to the customer after Resolved or Closed. One rating per request. */
export function RatingCard({
  workspaceId,
  ticketId,
  rating,
}: {
  workspaceId: string;
  ticketId: string;
  rating: TicketRating | null;
}) {
  const rate = useRateTicket();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);

  if (rating) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-2 p-5" role="status">
          <h2 className="text-lg font-semibold">Thanks for your feedback</h2>
          <Stars value={rating.stars} />
          {rating.comment && <p className="whitespace-pre-wrap text-[15px] text-muted-foreground">{rating.comment}</p>}
        </CardContent>
      </Card>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (stars < 1) {
      setMissing(true);
      return;
    }
    rate.mutate({ workspaceId, ticketId, stars, comment });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <h2 className="text-lg font-semibold">How did we do?</h2>
          <fieldset>
            <legend className="sr-only">Rating</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  aria-pressed={stars === n}
                  onClick={() => {
                    setStars(n);
                    setMissing(false);
                  }}
                  className="rounded p-1 hover:bg-secondary"
                >
                  <Star className={cn("size-7", n <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>
          {missing && <p role="alert" className="text-sm text-destructive">Choose 1 to 5 stars.</p>}
          <Label htmlFor="rating-comment">Anything to add? (optional)</Label>
          <Textarea id="rating-comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
          {rate.isError && <p role="alert" className="text-sm text-destructive">{rate.error.message}</p>}
          <div>
            <Button type="submit" disabled={rate.isPending}>
              {rate.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Send feedback
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
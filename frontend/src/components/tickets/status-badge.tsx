import { Badge, type BadgeProps } from "@/components/ui/badge";
import { STATUS_LABEL, type TicketStatus } from "@/types/ticket";

const variant: Record<TicketStatus, NonNullable<BadgeProps["variant"]>> = {
  OPEN: "info",
  IN_PROGRESS: "default",
  WAITING_FOR_CUSTOMER: "warning",
  RESOLVED: "success",
  CLOSED: "neutral",
};

/** The status as a word. The color only helps; the text carries the meaning. */
export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Badge variant={variant[status]}>{STATUS_LABEL[status]}</Badge>;
}
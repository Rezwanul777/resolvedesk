import { Badge, type BadgeProps } from "@/components/ui/badge";
import { STAFF_STATUS_LABEL, STATUS_LABEL, type TicketStatus } from "@/types/ticket";

const variant: Record<TicketStatus, NonNullable<BadgeProps["variant"]>> = {
  OPEN: "info",
  IN_PROGRESS: "default",
  WAITING_FOR_CUSTOMER: "warning",
  RESOLVED: "success",
  CLOSED: "neutral",
};

/**
 * The status as a word. The color only helps; the text carries the meaning.
 * Customers read "Waiting for you"; staff read "Waiting for customer".
 */
export function StatusBadge({
  status,
  audience = "customer",
}: {
  status: TicketStatus;
  audience?: "customer" | "staff";
}) {
  const label = audience === "staff" ? STAFF_STATUS_LABEL : STATUS_LABEL;
  return <Badge variant={variant[status]}>{label[status]}</Badge>;
}
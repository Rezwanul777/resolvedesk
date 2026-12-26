import { Badge, type BadgeProps } from "@/components/ui/badge";
import { PRIORITY_LABEL, type Priority } from "@/types/ticket";

const variant: Record<Priority, NonNullable<BadgeProps["variant"]>> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  URGENT: "danger",
};

/** The priority as a word. Color only helps. */
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge variant={variant[priority]}>{PRIORITY_LABEL[priority]}</Badge>;
}
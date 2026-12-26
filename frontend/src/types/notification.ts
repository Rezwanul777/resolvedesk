export type NotificationKind =
  | "TICKET_CREATED"
  | "NEW_TICKET"
  | "TICKET_REPLY"
  | "TICKET_RESOLVED"
  | "TICKET_ASSIGNED"
  | "TICKET_RATED"
  | "DEADLINE_WARNING"
  | "DEADLINE_MISSED";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Where to go when it is opened, for example /b/northwind/tickets/<id>. */
  href: string;
  businessName: string;
  createdAt: string;
  read: boolean;
};

export type NotificationList = { items: AppNotification[]; unreadCount: number };
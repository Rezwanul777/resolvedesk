
import { BookOpen, FileText, Eye, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Articles", value: "86", description: "All knowledge articles", icon: BookOpen },
  { title: "Published", value: "72", description: "Visible to customers", icon: Eye },
  { title: "Drafts", value: "14", description: "Waiting for publication", icon: FileText },
  { title: "Categories", value: "8", description: "Article categories", icon: PenLine },
];

const rows = [
  { id: "KB-001", name: "How to reset your password", detail: "Account & Security", status: "Published" },
  { id: "KB-002", name: "Understanding payment methods", detail: "Billing & Payments", status: "Published" },
  { id: "KB-003", name: "How to track your order", detail: "Orders & Delivery", status: "Published" },
  { id: "KB-004", name: "Refund policy and process", detail: "Billing & Payments", status: "Draft" },
];

export default function KnowledgeBasePage() {
  return (
    <ManagerListPage
      title="Knowledge Base"
      description="Create and manage self-service support articles."
      action={<Button className="bg-blue-950 hover:bg-blue-900">Create Article</Button>}
      stats={stats}
      rows={rows}
      searchPlaceholder="Search articles..."
    />
  );
}

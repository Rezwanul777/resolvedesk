
import ManagerDetailPage from "@/components/manager/pages/ManagerDetailPage";

type Props = {
  params: Promise<{ customerId: string }>;
};

export default async function CustomerDetailsPage({ params }: Props) {
  const { customerId } = await params;

  return (
    <ManagerDetailPage
      title="Customer Details"
      description="Review customer profile and ticket history."
      id={customerId}
      type="Customer"
    />
  );
}

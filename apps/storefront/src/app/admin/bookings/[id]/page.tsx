import BookingsDetailPageClient from '@/features/admin/bookings/components/BookingsDetailPageClient';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminBookingDetailPage({ params }: Props) {
  const { id } = await params;
  return <BookingsDetailPageClient bookingId={id} />;
}

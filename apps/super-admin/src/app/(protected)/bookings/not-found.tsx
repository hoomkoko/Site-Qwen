import { PageNotFound } from '@/components/shell/page-not-found';

export default function BookingsNotFound() {
  return <PageNotFound surface="Booking" backHref="/bookings" backLabel="Back to Bookings" />;
}

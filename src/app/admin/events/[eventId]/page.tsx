
import { AdminEventDetail } from '@/components/admin/event-detail';

export default function EditEventPage({ params }: { params: { eventId: string } }) {
  return <AdminEventDetail eventId={params.eventId} />;
}

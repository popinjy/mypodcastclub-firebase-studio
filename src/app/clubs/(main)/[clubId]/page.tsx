
import { PublicClubDetail } from '@/components/clubs/public-club-detail';

export default function PublicClubDetailsPage({ params }: { params: { clubId: string } }) {
  return <PublicClubDetail clubId={params.clubId} />;
}


import ClubDetailsClient from './club-details-client';

export default function PublicClubDetailsPage({ params }: { params: { clubId: string } }) {
  return <ClubDetailsClient clubId={params.clubId} />;
}

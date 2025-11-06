
import { MemberClubDetail } from "@/components/clubs/member-club-detail";

export default function MyClubDetailsPage({ params }: { params: { clubId: string } }) {
  return <MemberClubDetail clubId={params.clubId} />;
}

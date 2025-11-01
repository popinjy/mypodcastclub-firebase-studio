
'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ArrowLeft, UserX, Check, X } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, increment } from 'firebase/firestore';
import type { Club, MembershipRequest } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function RequestsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);
  const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);
  const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(
      collection(firestore, 'requests'),
      where('clubId', 'in', ownedClubIds),
      where('status', '==', 'pending')
    );
  }, [firestore, ownedClubIds]);

  const { data: requests, isLoading } = useCollection<MembershipRequest>(requestsQuery);

  const handleRequest = (request: MembershipRequest, approved: boolean) => {
    if (!firestore) return;

    const requestRef = doc(firestore, 'requests', request.id);
    const clubRef = doc(firestore, 'clubs', request.clubId);

    if (approved) {
      // Approve Logic
      updateDocumentNonBlocking(requestRef, { status: 'approved' });
      updateDocumentNonBlocking(clubRef, {
        [`members.${request.userId}`]: 'member',
        memberCount: increment(1)
      });
      toast({
        title: "Member Approved",
        description: `${request.userName} has been added to ${request.clubName}.`
      });
    } else {
      // Reject Logic
      updateDocumentNonBlocking(requestRef, { status: 'rejected' });
      toast({
        title: "Member Rejected",
        description: `${request.userName}'s request to join ${request.clubName} has been rejected.`
      });
    }
  };

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                  <Link href="/admin">
                      <ArrowLeft className="h-4 w-4" />
                      <span className="sr-only">Back to Admin</span>
                  </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Membership Requests ({isLoading ? '...' : requests?.length || 0})
              </h1>
            </div>

            {isLoading && <p>Loading requests...</p>}
            {!isLoading && requests && requests.length > 0 ? (
              <div className="space-y-4">
                {requests.map(req => (
                  <Card key={req.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={req.userAvatar} />
                        <AvatarFallback>{req.userName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{req.userName}</p>
                        <p className="text-sm text-muted-foreground">
                          Wants to join <span className="font-medium text-foreground">{req.clubName}</span>
                        </p>
                         <p className="text-xs text-muted-foreground">
                          Requested {formatDistanceToNow(req.date.toDate(), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="icon" variant="outline" onClick={() => handleRequest(req, false)}>
                        <X className="h-4 w-4" />
                        <span className="sr-only">Reject</span>
                      </Button>
                      <Button size="icon" onClick={() => handleRequest(req, true)}>
                        <Check className="h-4 w-4" />
                        <span className="sr-only">Approve</span>
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
               !isLoading && (
                 <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <UserX className="mx-auto h-12 w-12 text-muted-foreground" />
                    <p className="text-xl font-semibold mt-4">No Pending Requests</p>
                    <p className="text-muted-foreground mt-2">There are no new membership requests to review.</p>
                </div>
               )
            )}
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}


'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Check, X, UserX } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, increment } from 'firebase/firestore';
import type { MembershipRequest, Club } from '@/lib/types';


export default function RequestsPage() {
    const { toast } = useToast();
    const { user } = useUser();
    const firestore = useFirestore();

    const ownedClubsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
    }, [firestore, user]);
    const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);
    const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

    const requestsQuery = useMemoFirebase(() => {
        if (!firestore || ownedClubIds.length === 0) return null;
        return query(collection(firestore, 'requests'), where('clubId', 'in', ownedClubIds), where('status', '==', 'pending'));
    }, [firestore, ownedClubIds]);

    const { data: requests, isLoading } = useCollection<MembershipRequest>(requestsQuery);

    const handleRequest = (request: MembershipRequest, approved: boolean) => {
        if (!firestore) return;

        const requestRef = doc(firestore, 'requests', request.id);
        updateDocumentNonBlocking(requestRef, { status: approved ? 'approved' : 'rejected' });

        if (approved) {
            const clubRef = doc(firestore, 'clubs', request.clubId);
            updateDocumentNonBlocking(clubRef, {
                [`members.${request.userId}`]: 'member',
                memberCount: increment(1)
            });
        }
        
        toast({
            title: approved ? "Request Approved" : "Request Rejected",
            description: `${request.userName}'s request to join ${request.clubName} has been ${approved ? 'approved' : 'rejected'}.`
        });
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
                Membership Requests ({requests?.length || 0})
              </h1>
            </div>

            {isLoading ? <p>Loading requests...</p> : (
                requests && requests.length > 0 ? (
                    <div className="space-y-4">
                        {requests.map(request => (
                             <Card key={request.id} className="p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <Avatar className="h-12 w-12">
                                            <AvatarImage src={request.userAvatar} alt={request.userName} />
                                            <AvatarFallback>{request.userName.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-semibold">{request.userName}</p>
                                            <p className="text-sm text-muted-foreground">
                                                Requested to join <Badge variant="secondary">{request.clubName}</Badge>
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                on {new Date(request.date.seconds * 1000).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button size="sm" onClick={() => handleRequest(request, true)}>
                                            <Check className="mr-2 h-4 w-4" />Approve
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => handleRequest(request, false)}>
                                            <X className="mr-2 h-4 w-4" />Reject
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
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

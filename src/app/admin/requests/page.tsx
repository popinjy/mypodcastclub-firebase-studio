
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { MembershipRequest, Club } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, X, ArrowLeft, History } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, doc, updateDoc } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';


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
    return query(
        collection(firestore, 'requests'), 
        where('clubId', 'in', ownedClubIds),
        orderBy('date', 'desc')
    );
  }, [firestore, ownedClubIds]);

  const { data: allRequests, isLoading } = useCollection<MembershipRequest>(requestsQuery);

  const pendingRequests = useMemo(() => allRequests?.filter(r => r.status === 'pending') || [], [allRequests]);
  const reviewedRequests = useMemo(() => allRequests?.filter(r => r.status !== 'pending') || [], [allRequests]);


  const handleRequest = async (request: MembershipRequest, accepted: boolean) => {
    if (!firestore) return;
    
    const requestRef = doc(firestore, 'requests', request.id);
    const newStatus = accepted ? 'approved' : 'rejected';

    updateDocumentNonBlocking(requestRef, { status: newStatus });
    
    if (accepted) {
        const clubRef = doc(firestore, 'clubs', request.clubId);
        // This requires a read, so it can't be purely non-blocking with the current setup.
        // For a fully robust solution, this logic would move to a Cloud Function triggered by the request approval.
        // For client-side simplicity, we'll just update the members map.
        const memberPath = `members.${request.userId}`;
        const clubUpdatePayload: {[key: string]: any} = { [memberPath]: 'member' };
        
        const clubToUpdate = ownedClubs?.find(c => c.id === request.clubId);
        if (clubToUpdate) {
            clubUpdatePayload['memberCount'] = (clubToUpdate.memberCount || 0) + 1;
        }

        try {
            await updateDoc(clubRef, clubUpdatePayload);
        } catch (e) {
             console.error("Failed to update club members", e);
             // Rollback request status if club update fails? Complex without transactions.
        }
    }

    toast({
        title: accepted ? "Member Approved" : "Request Denied",
        description: `${request.userName} has been ${accepted ? 'added to' : 'denied from'} ${request.clubName}.`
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
                Membership Requests
              </h1>
            </div>

            <section>
                 {isLoading && <p>Loading requests...</p>}
                 {!isLoading && pendingRequests && pendingRequests.length > 0 ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Pending Requests ({pendingRequests.length})</CardTitle>
                            <CardDescription>Review and manage requests to join your clubs.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <div className="divide-y">
                                {pendingRequests.map(request => (
                                <div key={request.id} className="flex items-center justify-between py-4">
                                    <div className="flex items-center gap-4">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={request.userAvatar} alt={request.userName} />
                                        <AvatarFallback>{request.userName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold text-md">{request.userName}</p>
                                        <p className="text-sm text-muted-foreground">Wants to join <span className="font-medium text-foreground">{request.clubName}</span></p>
                                    </div>
                                    </div>
                                    <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => handleRequest(request, false)}>
                                        <X className="mr-2 h-4 w-4" /> Reject
                                    </Button>
                                    <Button size="sm" onClick={() => handleRequest(request, true)}>
                                        <Check className="mr-2 h-4 w-4" /> Approve
                                    </Button>
                                    </div>
                                </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    !isLoading && (
                        <div className="text-center py-16 border-2 border-dashed rounded-lg">
                            <p className="text-xl font-semibold">All caught up!</p>
                            <p className="text-muted-foreground mt-2">There are no pending membership requests for your clubs.</p>
                        </div>
                    )
                )}
            </section>

             <section>
                <h2 className="text-2xl font-semibold font-headline mb-4">Request History</h2>
                {!isLoading && reviewedRequests && reviewedRequests.length > 0 ? (
                    <Card>
                        <CardHeader>
                           <CardTitle>Reviewed Requests ({reviewedRequests.length})</CardTitle>
                           <CardDescription>A log of all past membership requests for your clubs.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <div className="divide-y">
                                {reviewedRequests.map(request => (
                                <div key={request.id} className="flex items-center justify-between py-3">
                                    <div className="flex items-center gap-4">
                                    <Avatar className="h-9 w-9">
                                        <AvatarImage src={request.userAvatar} alt={request.userName} />
                                        <AvatarFallback>{request.userName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold text-sm">{request.userName}</p>
                                        <p className="text-xs text-muted-foreground">
                                            Request for <span className="font-medium text-foreground">{request.clubName}</span>
                                            {request.date?.seconds && (
                                                <> &middot; {formatDistanceToNow(new Date(request.date.seconds * 1000), { addSuffix: true })}</>
                                            )}
                                        </p>
                                    </div>
                                    </div>
                                    <Badge variant={request.status === 'approved' ? 'secondary' : 'destructive'}>
                                        {request.status}
                                    </Badge>
                                </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    !isLoading && (
                        <div className="text-center py-16 border-2 border-dashed rounded-lg">
                            <History className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="text-xl font-semibold mt-4">No Request History</p>
                            <p className="text-muted-foreground mt-2">Previously reviewed requests will appear here.</p>
                        </div>
                    )
                )}
            </section>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

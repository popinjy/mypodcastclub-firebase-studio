
'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { mockMembershipRequests as initialRequests, mockCurrentUser } from '@/lib/mock-data';
import type { MembershipRequest } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, X, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useClubs } from '@/context/clubs-context';

export default function RequestsPage() {
  const [requests, setRequests] = useState<MembershipRequest[]>(initialRequests);
  const { toast } = useToast();
  const { clubs } = useClubs();

  // Get the IDs of the clubs the current user owns
  const ownedClubIds = useMemo(() => {
    return clubs.filter(club => club.ownerId === mockCurrentUser.id).map(club => club.id);
  }, [clubs]);

  // Filter requests to only show those for clubs the user owns
  const filteredRequests = useMemo(() => {
    return requests.filter(request => ownedClubIds.includes(request.club.id));
  }, [requests, ownedClubIds]);

  const handleRequest = (requestId: string, accepted: boolean) => {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    setRequests(requests.filter(r => r.id !== requestId));
    toast({
        title: accepted ? "Member Approved" : "Member Rejected",
        description: `${request.user.name} has been ${accepted ? 'added to' : 'rejected from'} ${request.club.name}.`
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
                 {filteredRequests.length > 0 ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Pending Requests ({filteredRequests.length})</CardTitle>
                            <CardDescription>Review and manage requests to join your clubs.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <div className="divide-y">
                                {filteredRequests.map(request => (
                                <div key={request.id} className="flex items-center justify-between py-4">
                                    <div className="flex items-center gap-4">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={request.user.avatarUrl} alt={request.user.name} />
                                        <AvatarFallback>{request.user.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold text-md">{request.user.name}</p>
                                        <p className="text-sm text-muted-foreground">Wants to join <span className="font-medium text-foreground">{request.club.name}</span></p>
                                    </div>
                                    </div>
                                    <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => handleRequest(request.id, false)}>
                                        <X className="mr-2 h-4 w-4" /> Reject
                                    </Button>
                                    <Button onClick={() => handleRequest(request.id, true)}>
                                        <Check className="mr-2 h-4 w-4" /> Approve
                                    </Button>
                                    </div>
                                </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="text-center py-16 border-2 border-dashed rounded-lg">
                        <p className="text-xl font-semibold">All caught up!</p>
                        <p className="text-muted-foreground mt-2">There are no pending membership requests for your clubs.</p>
                    </div>
                )}
            </section>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

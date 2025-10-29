'use client';

import { useState } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { mockMembershipRequests as initialRequests, mockPodcastSuggestions } from '@/lib/mock-data';
import type { MembershipRequest } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, X, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

export default function AdminPage() {
  const [requests, setRequests] = useState<MembershipRequest[]>(initialRequests);
  const { toast } = useToast();
  const suggestionCount = mockPodcastSuggestions.filter(s => s.status === 'pending').length;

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
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Club Administration
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Member Requests</CardTitle>
                        <CardDescription>Accept or reject new member requests.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {requests.length > 0 ? (
                          <div className="space-y-4">
                            {requests.map(request => (
                              <div key={request.id} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <Avatar>
                                    <AvatarImage src={request.user.avatarUrl} alt={request.user.name} />
                                    <AvatarFallback>{request.user.name.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-semibold text-sm">{request.user.name}</p>
                                    <p className="text-xs text-muted-foreground">Wants to join {request.club.name}</p>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => handleRequest(request.id, false)}>
                                    <X className="h-4 w-4" />
                                  </Button>
                                  <Button size="icon" className="h-8 w-8" onClick={() => handleRequest(request.id, true)}>
                                    <Check className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted-foreground text-center">No pending requests.</p>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Podcast Suggestions</CardTitle>
                        <CardDescription>
                            {suggestionCount > 0
                                ? `You have ${suggestionCount} new suggestion${suggestionCount > 1 ? 's' : ''} to review.`
                                : 'View and manage suggested podcasts.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center">
                         {suggestionCount > 0 ? (
                            <Button asChild className="w-full">
                                <Link href="/admin/suggestions">
                                    Review Suggestions
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                         ) : (
                            <p className="text-muted-foreground text-center">No new suggestions.</p>
                         )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Create Event</CardTitle>
                        <CardDescription>Schedule the next club meeting.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full">Create New Event</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Message Members</CardTitle>
                        <CardDescription>Send an announcement to all members.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full" variant="outline">Send Message</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Club Settings</CardTitle>
                        <CardDescription>Manage club details or close the club.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full" variant="outline">View Settings</Button>
                    </CardContent>
                </Card>
            </div>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}


'use client';

import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club, PodcastSuggestion, MembershipRequest } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';


export default function AdminPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading: isLoadingClubs } = useCollection<Club>(ownedClubsQuery);

  const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

  const suggestionsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(collection(firestore, 'suggestions'), where('clubId', 'in', ownedClubIds), where('status', '==', 'pending'));
  }, [firestore, ownedClubIds]);
  const { data: suggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(suggestionsQuery);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(
      collection(firestore, 'requests'),
      where('clubId', 'in', ownedClubIds),
      where('status', '==', 'pending')
    );
  }, [firestore, ownedClubIds]);
  const { data: requests, isLoading: isLoadingRequests } = useCollection<MembershipRequest>(requestsQuery);

  const requestCount = requests?.length || 0;
  const suggestionCount = suggestions?.length || 0;
  const isLoading = isLoadingClubs || isLoadingRequests || isLoadingSuggestions;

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
                        <CardTitle className="flex items-center gap-2">
                            Member Requests
                            {requestCount > 0 && <Badge>{requestCount} New</Badge>}
                        </CardTitle>
                        <CardDescription>
                             {isLoading ? 'Loading...' : 
                                (requestCount > 0
                                    ? `You have ${requestCount} new request${requestCount > 1 ? 's' : ''} to review.`
                                    : 'Approve or deny new member requests.'
                                )
                            }
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center">
                        {!isLoading ? (
                            <Button asChild className="w-full">
                                <Link href="/admin/requests">
                                    {requestCount > 0 ? 'Review Requests' : 'View Requests'}
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        ) : (
                            <div className="h-10 w-full rounded-md bg-muted animate-pulse" />
                        )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Manage Members</CardTitle>
                        <CardDescription>View all members of your clubs and remove them if necessary.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Button asChild className="w-full">
                            <Link href="/admin/members">
                                View Members
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           Podcast Suggestions
                           {suggestionCount > 0 && <Badge>{suggestionCount} New</Badge>}
                        </CardTitle>
                        <CardDescription>
                            {isLoadingSuggestions ? 'Loading...' :
                                (suggestionCount > 0
                                    ? `You have ${suggestionCount} new suggestion${suggestionCount > 1 ? 's' : ''} to review.`
                                    : 'View and manage suggested podcasts.')
                            }
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         {!isLoadingSuggestions ? (
                            <Button asChild className="w-full">
                                <Link href="/admin/suggestions">
                                    {suggestionCount > 0 ? 'Review Suggestions' : 'View Suggestions'}
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                         ) : (
                             <div className="h-10 w-full rounded-md bg-muted animate-pulse" />
                         )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Manage Events</CardTitle>
                        <CardDescription>Create and view upcoming events for your clubs.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild className="w-full">
                           <Link href="/admin/events">
                                Manage Events
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Message Members</CardTitle>
                        <CardDescription>Send an announcement to all members.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Button asChild className="w-full" variant="outline">
                            <Link href="/messages">
                                <MessageSquare className="mr-2 h-4 w-4" />
                                Send Message
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Club Settings</CardTitle>
                        <CardDescription>Manage club details or close the club.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild className="w-full" variant="outline">
                            <Link href="/admin/settings">View Settings</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}


'use client';

import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CalendarOff, Lock } from 'lucide-react';
import { useMemo } from 'react';
import { Club, ClubEvent } from '@/lib/types';
import { format } from 'date-fns';
import { useUser, useDoc, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, orderBy } from 'firebase/firestore';

const EventCard = ({ event }: { event: ClubEvent }) => (
  <Card>
    <CardHeader>
      {event.date && <CardDescription>{format(new Date(event.date.seconds * 1000), "EEEE, MMMM do, yyyy 'at' h:mm a")}</CardDescription>}
      <CardTitle className="text-xl">{event.title}</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      {event.location && <p className="text-sm text-muted-foreground"><strong>Location:</strong> {event.location}</p>}
      {event.details && <p className="text-sm">{event.details}</p>}
      <div className="p-3 rounded-md bg-muted/50 border flex items-center gap-4">
        <Image src={event.podcastArtworkUrl} alt={event.podcastTitle} width={50} height={50} className="rounded-lg" />
        <div>
          <p className="text-sm text-muted-foreground">Episode for discussion:</p>
          <p className="font-semibold">{event.podcastEpisodeTitle}</p>
          <p className="text-sm text-muted-foreground">{event.podcastTitle}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function ClubEventsPage() {
  const params = useParams();
  const clubId = params.clubId as string;
  const firestore = useFirestore();
  const { user } = useUser();

  const clubRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);
  const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);
  
  const canViewEvents = useMemo(() => {
      if (!club) return false;
      if (club.visibility === 'public') return true;
      if (user && club.members && club.members[user.uid]) return true;
      return false;
  }, [club, user]);

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || !canViewEvents) return null; // Don't query if we can't view
    return query(collection(firestore, 'events'), where('clubId', '==', clubId), orderBy('date', 'desc'));
  }, [firestore, clubId, canViewEvents]);
  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  const { upcomingEvents, pastEvents } = useMemo(() => {
    if (!events) return { upcomingEvents: [], pastEvents: [] };
    const now = new Date();
    
    const upcoming = events
        .filter(event => new Date(event.date.seconds * 1000) >= now)
        .sort((a, b) => a.date.seconds - b.date.seconds);

    const past = events
        .filter(event => new Date(event.date.seconds * 1000) < now)
        .sort((a, b) => b.date.seconds - a.date.seconds);

    return { upcomingEvents: upcoming, pastEvents: past };
  }, [events]);

  const isLoading = isLoadingClub || (canViewEvents && isLoadingEvents);

  if (isLoading) {
    return (
        <SidebarProvider defaultOpen>
            <AppSidebar />
            <SidebarInset className="bg-background">
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8"><div>Loading...</div></main>
            </SidebarInset>
        </SidebarProvider>
    )
  }

  if (!club) {
    notFound();
  }
  
  if (!canViewEvents) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8 space-y-8">
                    <div className="flex items-center gap-4">
                        <Button asChild variant="outline" size="icon" className="h-8 w-8">
                            <Link href={`/clubs/${club.id}`}>
                                <ArrowLeft className="h-4 w-4" />
                                <span className="sr-only">Back to Club</span>
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-3xl font-headline font-bold text-foreground">
                                Club Meetings
                            </h1>
                            <p className="text-muted-foreground">For {club.name}</p>
                        </div>
                    </div>
                     <div className="text-center py-16 border-2 border-dashed rounded-lg">
                        <Lock className="mx-auto h-12 w-12 text-muted-foreground" />
                        <p className="text-xl font-semibold mt-4">This Club's Events are Private</p>
                        <p className="text-muted-foreground mt-2">You must be a member to view the event schedule.</p>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href={`/clubs/${club.id}`}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Club</span>
              </Link>
            </Button>
            <div>
                <h1 className="text-3xl font-headline font-bold text-foreground">
                    Club Meetings
                </h1>
                 <p className="text-muted-foreground">For {club.name}</p>
            </div>
          </div>

          <section>
            <h2 className="text-2xl font-semibold font-headline mb-4">Upcoming Meetings ({upcomingEvents.length})</h2>
            {upcomingEvents.length > 0 ? (
                <div className="space-y-6">
                    {upcomingEvents.map(event => <EventCard key={event.id} event={event} />)}
                </div>
            ) : (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <CalendarOff className="mx-auto h-12 w-12 text-muted-foreground" />
                    <p className="text-xl font-semibold mt-4">No Upcoming Meetings</p>
                    <p className="text-muted-foreground mt-2">Check back soon for new events.</p>
                </div>
            )}
          </section>

          <section>
            <h2 className="text-2xl font-semibold font-headline mb-4">Past Meetings ({pastEvents.length})</h2>
            {pastEvents.length > 0 ? (
                 <div className="space-y-6">
                    {pastEvents.map(event => <EventCard key={event.id} event={event} />)}
                </div>
            ) : (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground">No past meetings to show.</p>
                </div>
            )}
          </section>

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

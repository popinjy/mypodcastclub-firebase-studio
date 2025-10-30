
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { format } from 'date-fns';
import { CalendarOff, ChevronRight } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Club, ClubEvent } from '@/lib/types';


export function ViewEventsList() {
  const { user } = useUser();
  const firestore = useFirestore();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading: isLoadingClubs } = useCollection<Club>(ownedClubsQuery);
  const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(collection(firestore, 'events'), where('clubId', 'in', ownedClubIds), orderBy('date', 'desc'));
  }, [firestore, ownedClubIds]);

  const { data: allEvents, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  const isLoading = isLoadingClubs || isLoadingEvents;


  if (isLoading) {
    return <p>Loading events...</p>;
  }

  if (!allEvents || allEvents.length === 0) {
    return (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <CalendarOff className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-xl font-semibold mt-4">No Events Scheduled</p>
            <p className="text-muted-foreground mt-2">Create an event to get started.</p>
        </div>
    )
  }


  return (
    <Card>
      <CardHeader>
        <CardTitle>All Scheduled Events</CardTitle>
        <CardDescription>
          Here are all the upcoming and past events for your clubs. Click an event to view details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          {allEvents.map((event) => (
            <Link key={event.id} href={`/admin/events/${event.id}`} className="block transition-colors hover:bg-muted/50">
              <div className="py-4 px-2 grid grid-cols-[1fr_auto] items-center gap-4">
                  <div>
                    <p className="font-semibold text-lg">{event.title}</p>
                    <p className="text-sm text-muted-foreground">
                      For <span className="font-medium text-foreground">{event.clubName}</span> on {event.date ? format(new Date(event.date.seconds * 1000), "EEEE, MMMM do, yyyy 'at' h:mm a") : 'Date TBD'}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

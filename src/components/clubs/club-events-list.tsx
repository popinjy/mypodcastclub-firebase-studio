
'use client';

import { useMemo } from 'react';
import type { ClubEvent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Calendar, Clock, MapPin, Link as LinkIcon, Podcast, Check, Users, UserCheck, UserX } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useFirestore, useCollection, useMemoFirebase, useUser, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, increment } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface ClubEventsListProps {
  clubId: string;
}

export function ClubEventsList({ clubId }: ClubEventsListProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return query(collection(firestore, 'events'), where('clubId', '==', clubId));
  }, [firestore, clubId]);

  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  const upcomingEvents = useMemo(() => 
    (events || [])
      .filter(e => new Date(e.date.seconds * 1000) >= new Date())
      .sort((a, b) => a.date.seconds - b.date.seconds),
    [events]
  );

  const pastEvents = useMemo(() => 
    (events || [])
      .filter(e => new Date(e.date.seconds * 1000) < new Date())
      .sort((a, b) => b.date.seconds - a.date.seconds),
    [events]
  );

  const handleRsvp = (event: ClubEvent, status: 'going' | 'not-going') => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: "Not logged in" });
      return;
    }
    
    const eventRef = doc(firestore, 'events', event.id);
    updateDocumentNonBlocking(eventRef, {
        [`rsvps.${user.uid}`]: status
    });

    toast({ title: "RSVP Updated!", description: `You've marked yourself as ${status} for "${event.title}".`});
  };

  if (isLoadingEvents) {
    return <p>Loading events...</p>;
  }
  
  if (!events || events.length === 0) {
      return (
          <Card>
            <CardHeader>
                <CardTitle>Events</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-center text-muted-foreground py-4">No events scheduled for this club yet.</p>
            </CardContent>
        </Card>
      )
  }

  return (
    <div className="space-y-6">
        {upcomingEvents.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle>Upcoming Events ({upcomingEvents.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {upcomingEvents.map(event => {
                        const userRsvpStatus = user ? event.rsvps?.[user.uid] : undefined;
                        const goingCount = event.rsvps ? Object.values(event.rsvps).filter(s => s === 'going').length : 0;
                        return (
                            <Card key={event.id} className="p-4">
                                <div className="flex flex-col sm:flex-row sm:items-start sm:gap-4">
                                    {event.podcastEpisodes && event.podcastEpisodes.length > 0 && (
                                        <Image 
                                            src={event.podcastEpisodes[0].artworkUrl} 
                                            alt={event.podcastEpisodes[0].podcastName || ''}
                                            width={80}
                                            height={80}
                                            className="rounded-md w-full h-auto sm:w-20 sm:h-20 mb-4 sm:mb-0"
                                        />
                                    )}
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-lg">{event.title}</h3>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                                            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> {new Date(event.date.seconds * 1000).toLocaleDateString()}</span>
                                            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4"/> {event.time}</span>
                                            {event.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4"/> {event.location}</span>}
                                            {event.virtualLink && <span className="flex items-center gap-1.5"><LinkIcon className="w-4 h-4"/> Online</span>}
                                        </div>
                                        <p className="text-sm text-foreground/80 mt-2 line-clamp-2">{event.details}</p>
                                    </div>
                                    <div className="flex flex-col gap-2 items-stretch mt-4 sm:mt-0 self-start sm:self-center text-center">
                                        <div className="flex justify-center gap-2">
                                            <Button size="sm" variant={userRsvpStatus === 'going' ? 'default' : 'outline'} onClick={() => handleRsvp(event, 'going')}>
                                                <UserCheck className="mr-2 h-4 w-4" /> Going
                                            </Button>
                                            <Button size="sm" variant={userRsvpStatus === 'not-going' ? 'secondary' : 'outline'} onClick={() => handleRsvp(event, 'not-going')}>
                                                <UserX className="mr-2 h-4 w-4" /> Can't Go
                                            </Button>
                                        </div>
                                        {goingCount > 0 && <span className="text-xs text-muted-foreground">{goingCount} going</span>}
                                        <Button asChild size="sm" variant="ghost" className="mt-1">
                                            <Link href={`/events/${event.id}`}>View Details</Link>
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        )
                    })}
                </CardContent>
            </Card>
        )}
        
        {pastEvents.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle>Past Events ({pastEvents.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                     {pastEvents.map(event => (
                        <Card key={event.id} className="p-3 flex items-center justify-between">
                             <div className="flex items-center gap-4">
                                {event.podcastEpisodes && event.podcastEpisodes.length > 0 && (
                                     <Image 
                                        src={event.podcastEpisodes[0].artworkUrl} 
                                        alt={event.podcastEpisodes[0].podcastName || ''}
                                        width={40}
                                        height={40}
                                        className="rounded-md"
                                    />
                                )}
                                <div>
                                    <p className="font-medium">{event.title}</p>
                                    <p className="text-sm text-muted-foreground">{new Date(event.date.seconds * 1000).toLocaleDateString()}</p>
                                </div>
                            </div>
                             <Button asChild size="sm" variant="ghost">
                                <Link href={`/events/${event.id}`}>View Recap</Link>
                             </Button>
                        </Card>
                    ))}
                </CardContent>
            </Card>
        )}

    </div>
  );
}

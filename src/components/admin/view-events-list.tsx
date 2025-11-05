
'use client';

import type { ClubEvent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Calendar, Clock, MapPin, Link as LinkIcon, Trash2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useFirestore, deleteDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from '../ui/badge';

interface ViewEventsListProps {
  clubId: string;
  events: ClubEvent[];
  isLoading: boolean;
}

export function ViewEventsList({ clubId, events, isLoading }: ViewEventsListProps) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleDeleteEvent = (event: ClubEvent) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'events', event.id));
    toast({
      variant: 'destructive',
      title: 'Event Deleted',
      description: `The event "${event.title}" has been deleted.`,
    });
  };

  const upcomingEvents = events.filter(e => new Date(e.date.seconds * 1000) >= new Date()).sort((a,b) => a.date.seconds - b.date.seconds);
  const pastEvents = events.filter(e => new Date(e.date.seconds * 1000) < new Date()).sort((a,b) => b.date.seconds - a.date.seconds);

  if (isLoading) {
    return <p>Loading events...</p>;
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Upcoming Events ({upcomingEvents.length})</CardTitle>
                <CardDescription>Events that are scheduled for the future.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {upcomingEvents.length > 0 ? (
                    upcomingEvents.map(event => (
                        <Card key={event.id} className="p-4 flex items-start justify-between">
                            <div className="flex items-start gap-4">
                                {event.podcastEpisodes && event.podcastEpisodes.length > 0 && (
                                    <Image 
                                        src={event.podcastEpisodes[0].artworkUrl} 
                                        alt={event.podcastEpisodes[0].podcastName || ''}
                                        width={56}
                                        height={56}
                                        className="rounded-md w-14 h-14"
                                    />
                                )}
                                <div>
                                    <h3 className="font-semibold text-lg">{event.title}</h3>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> {new Date(event.date.seconds * 1000).toLocaleDateString()}</span>
                                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4"/> {event.time}</span>
                                        {event.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4"/> {event.location}</span>}
                                        {event.virtualLink && <span className="flex items-center gap-1.5"><LinkIcon className="w-4 h-4"/> Online</span>}
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button asChild size="sm" variant="outline">
                                    <Link href={`/admin/events/${event.id}`}>View & Edit <ArrowRight className="ml-2 h-4 w-4" /></Link>
                                </Button>
                            </div>
                        </Card>
                    ))
                ) : (
                    <p className="text-center text-muted-foreground py-4">No upcoming events scheduled.</p>
                )}
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Past Events ({pastEvents.length})</CardTitle>
                <CardDescription>Events that have already occurred.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                 {pastEvents.length > 0 ? (
                    pastEvents.map(event => (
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
                            <div className="flex items-center gap-2">
                                <Badge variant="outline">Past</Badge>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete the event "{event.title}".
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteEvent(event)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                 <Button asChild size="sm" variant="ghost">
                                    <Link href={`/admin/events/${event.id}`}>View & Edit</Link>
                                 </Button>
                            </div>
                        </Card>
                    ))
                ) : (
                    <p className="text-center text-muted-foreground py-4">No past events found.</p>
                )}
            </CardContent>
        </Card>

    </div>
  );
}

    

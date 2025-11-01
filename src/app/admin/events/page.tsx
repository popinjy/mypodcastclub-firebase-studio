
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, MapPin, PlusCircle, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, orderBy, doc } from 'firebase/firestore';
import type { Club, ClubEvent } from '@/lib/types';
import { CreateEventDialog } from '@/components/admin/create-event-dialog';
import { format, isPast } from 'date-fns';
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
import { useToast } from '@/hooks/use-toast';

export default function EventsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);
  const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);
  const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(
      collection(firestore, 'events'), 
      where('clubId', 'in', ownedClubIds),
      orderBy('date', 'desc')
    );
  }, [firestore, ownedClubIds]);

  const { data: events, isLoading } = useCollection<ClubEvent>(eventsQuery);

  const upcomingEvents = useMemo(() => events?.filter(e => !isPast(e.date.toDate())) || [], [events]);
  const pastEvents = useMemo(() => events?.filter(e => isPast(e.date.toDate())) || [], [events]);
  
  const handleDelete = (eventId: string, eventTitle: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'events', eventId));
    toast({
      variant: 'destructive',
      title: 'Event Deleted',
      description: `The event "${eventTitle}" has been deleted.`
    });
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href="/admin">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Admin</span>
                </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Manage Events
              </h1>
            </div>
            {ownedClubs && ownedClubs.length > 0 && (
                <CreateEventDialog ownedClubs={ownedClubs} />
            )}
          </div>
          
          {!isLoading && (!ownedClubs || ownedClubs.length === 0) && (
            <Card className="flex flex-col items-center justify-center p-8 text-center">
                  <CardHeader>
                      <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-4">
                          <Calendar className="w-8 h-8" />
                      </div>
                      <CardTitle>Create a club first!</CardTitle>
                  </CardHeader>
                  <CardContent>
                      <p className="text-muted-foreground">
                          You need to own a club before you can create events for it.
                      </p>
                      <Button asChild className="mt-4"><Link href="/">Go to Dashboard</Link></Button>
                  </CardContent>
              </Card>
          )}

          {isLoading && <p>Loading events...</p>}

          {!isLoading && ownedClubs && ownedClubs.length > 0 && (
              <>
                <section>
                  <h2 className="text-2xl font-semibold font-headline mb-4">Upcoming Events ({upcomingEvents.length})</h2>
                  {upcomingEvents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {upcomingEvents.map(event => (
                        <Card key={event.id} className="flex flex-col">
                           <CardHeader>
                              <CardTitle>{event.title}</CardTitle>
                              <CardDescription>For: {event.clubName}</CardDescription>
                           </CardHeader>
                           <CardContent className="space-y-4 flex-grow">
                              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <Calendar className="w-4 h-4"/>
                                <span className="text-foreground">{format(event.date.toDate(), 'PPP')}</span>
                              </div>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <Clock className="w-4 h-4"/>
                                <span className="text-foreground">{event.time}</span>
                              </div>
                               <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <MapPin className="w-4 h-4"/>
                                <span className="text-foreground">{event.location}</span>
                              </div>
                              {event.podcast && (
                                <div className="flex items-start gap-3 pt-2">
                                  <Image src={event.podcast.artworkUrl} alt={event.podcast.podcastName} width={50} height={50} className="rounded-md" />
                                  <div>
                                    <p className="font-semibold text-sm leading-tight">{event.podcast.episodeTitle}</p>
                                    <p className="text-xs text-muted-foreground">{event.podcast.podcastName}</p>
                                  </div>
                                </div>
                              )}
                           </CardContent>
                           <CardFooter className="flex justify-end gap-2">
                              <Button variant="outline" asChild><Link href={`/admin/events/${event.id}`}>View Details</Link></Button>
                           </CardFooter>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No upcoming events scheduled.</p>
                  )}
                </section>
                <section>
                  <h2 className="text-2xl font-semibold font-headline mb-4">Past Events ({pastEvents.length})</h2>
                   {pastEvents.length > 0 ? (
                    <div className="space-y-2">
                      {pastEvents.map(event => (
                        <Card key={event.id} className="flex items-center p-3 justify-between">
                            <div>
                                <p className="font-semibold">{event.title}</p>
                                <p className="text-sm text-muted-foreground">{event.clubName} &middot; {format(event.date.toDate(), 'PPP')}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" asChild size="sm">
                                    <Link href={`/admin/events/${event.id}`}>View</Link>
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                            <Trash2 className="h-4 w-4"/>
                                        </Button>
                                    </AlertDialogTrigger>
                                     <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will permanently delete the event "{event.title}". This action cannot be undone.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(event.id, event.title)}>Delete Event</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No past events found.</p>
                  )}
                </section>
              </>
          )}

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

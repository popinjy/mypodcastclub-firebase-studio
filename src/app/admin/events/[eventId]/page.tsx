
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useParams, notFound } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, MapPin, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { ClubEvent } from '@/lib/types';
import { format } from 'date-fns';

export default function EditEventPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  const firestore = useFirestore();

  const eventRef = useMemoFirebase(() => {
    if (!firestore || !eventId) return null;
    return doc(firestore, 'events', eventId);
  }, [firestore, eventId]);

  const { data: event, isLoading } = useDoc<ClubEvent>(eventRef);

  if (isLoading) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                <p>Loading event...</p>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
  }
  
  if (!event) {
    notFound();
  }
  
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-center gap-4 mb-8">
             <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin/events">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Events</span>
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                {event.title}
              </h1>
              <p className="text-muted-foreground">Event details for {event.clubName}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Event Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-foreground/80">{event.details}</p>
                        
                         {event.podcast && (
                            <div>
                                <h3 className="font-semibold mb-2">Featured Podcast</h3>
                                <div className="flex items-center gap-4 p-3 rounded-md border bg-muted/50">
                                    <Image src={event.podcast.artworkUrl} alt={event.podcast.podcastName} width={60} height={60} className="rounded-md" />
                                    <div>
                                        <p className="font-semibold">{event.podcast.episodeTitle}</p>
                                        <p className="text-sm text-muted-foreground">{event.podcast.podcastName}</p>
                                    </div>
                                </div>
                           </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-6">
                <Card>
                     <CardHeader>
                        <CardTitle className="text-lg">Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex items-center gap-3 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span className="text-foreground">{format(event.date.toDate(), 'eeee, MMMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span className="text-foreground">{event.time}</span>
                        </div>
                         <div className="flex items-center gap-3 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span className="text-foreground">{event.location}</span>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                       <Button><Edit className="mr-2 h-4 w-4" /> Edit Event</Button>
                       <Button variant="destructive-outline"><Trash2 className="mr-2 h-4 w-4" /> Delete Event</Button>
                    </CardContent>
                </Card>
            </div>
          </div>

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

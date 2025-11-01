
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { notFound, useParams } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, MapPin, Podcast } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { ClubEvent } from '@/lib/types';
import { doc } from 'firebase/firestore';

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
        )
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
                <p className="text-muted-foreground">Event Details for {event.clubName}</p>
            </div>
          </div>
          
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Event Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <p className="text-muted-foreground">{event.details}</p>
                        </CardContent>
                    </Card>
                     {event.podcastEpisodeTitle && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Featured Podcast</CardTitle>
                            </CardHeader>
                            <CardContent className="flex items-center gap-4">
                                {event.podcastArtworkUrl && (
                                    <Image src={event.podcastArtworkUrl} alt={event.podcastTitle || ''} width={80} height={80} className="rounded-md" />
                                )}
                                <div>
                                    <h3 className="font-semibold">{event.podcastEpisodeTitle}</h3>
                                    <p className="text-sm text-muted-foreground">{event.podcastTitle}</p>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Logistics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Date</p>
                                    <p className="text-muted-foreground">{new Date(event.date.seconds * 1000).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Time</p>
                                    <p className="text-muted-foreground">{event.time}</p>
                                </div>
                            </div>
                            {event.location && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                        <p className="font-medium">Location</p>
                                        <p className="text-muted-foreground">{event.location}</p>
                                    </div>
                                </div>
                            )}
                             {event.virtualLink && (
                                <div className="flex items-start gap-3">
                                    <Link className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                        <p className="font-medium">Virtual Link</p>
                                        <a href={event.virtualLink} target="_blank" rel="noopener noreferrer" className="text-primary underline">{event.virtualLink}</a>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

            </div>

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

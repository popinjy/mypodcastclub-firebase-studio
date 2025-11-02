
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, useParams } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar as CalendarIcon, Clock, MapPin, Link as LinkIcon, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { ClubEvent } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

export default function ViewEventPage() {
    const params = useParams();
    const eventId = params.eventId as string;
    const firestore = useFirestore();

    const eventRef = useMemoFirebase(() => {
        if (!firestore || !eventId) return null;
        return doc(firestore, 'events', eventId);
    }, [firestore, eventId]);

    const { data: event, isLoading, error } = useDoc<ClubEvent>(eventRef);

    if (isLoading) {
        return (
             <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8">
                        <div className="flex justify-center items-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        )
    }

    if (!event) {
        if (!isLoading && (error || !event)) {
             return (
                <SidebarProvider>
                    <AppSidebar />
                    <SidebarInset>
                        <AppHeader />
                         <main className="p-4 sm:p-6 lg:p-8 text-center">
                            <h1 className="text-2xl font-bold">Event Not Found</h1>
                            <p className="text-muted-foreground mt-2">The event you are looking for does not exist or has been removed.</p>
                            <Button asChild className="mt-4">
                                <Link href="/">Return to Dashboard</Link>
                            </Button>
                        </main>
                    </SidebarInset>
                </SidebarProvider>
            )
        }
        notFound();
    }
  
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
            <div className="flex items-start justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Button asChild variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                        <Link href={`/my-clubs/${event.clubId}`}>
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back to Club</span>
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-headline font-bold text-foreground">
                            {event.title}
                        </h1>
                        <p className="text-muted-foreground">Event Details for {event.clubName}</p>
                    </div>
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
                    <Card>
                        <CardHeader>
                            <CardTitle>Featured Podcasts</CardTitle>
                        </CardHeader>
                        <CardContent>
                           {event.podcastEpisodes && event.podcastEpisodes.length > 0 ? (
                                event.podcastEpisodes.length > 1 ? (
                                    <Carousel className="w-full max-w-lg mx-auto">
                                        <CarouselContent>
                                            {event.podcastEpisodes.map((episode, index) => (
                                                <CarouselItem key={index}>
                                                    <div className="p-1">
                                                        <div className="flex items-center gap-4 p-4 rounded-md border bg-muted/50">
                                                            <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={80} height={80} className="rounded-md" />
                                                            <div>
                                                                <h3 className="font-semibold">{episode.episodeTitle}</h3>
                                                                <p className="text-sm text-muted-foreground">{episode.podcastName}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </CarouselItem>
                                            ))}
                                        </CarouselContent>
                                        <CarouselPrevious />
                                        <CarouselNext />
                                    </Carousel>
                                ) : (
                                    <div className="flex items-center gap-4">
                                        <Image src={event.podcastEpisodes[0].artworkUrl} alt={event.podcastEpisodes[0].podcastName || ''} width={80} height={80} className="rounded-md" />
                                        <div>
                                            <h3 className="font-semibold">{event.podcastEpisodes[0].episodeTitle}</h3>
                                            <p className="text-sm text-muted-foreground">{event.podcastEpisodes[0].podcastName}</p>
                                        </div>
                                    </div>
                                )
                            ) : <p className="text-muted-foreground text-center py-4">No featured podcasts.</p>}
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Logistics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <CalendarIcon className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Date</p>
                                    <p className="text-muted-foreground">{event.date?.toDate().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Time</p>
                                    <p className="text-muted-foreground">{event.time}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Location</p>
                                    <p className="text-muted-foreground">{event.location || 'Not specified'}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <LinkIcon className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Virtual Link</p>
                                    {event.virtualLink ? <a href={event.virtualLink} target="_blank" rel="noopener noreferrer" className="text-primary underline">{event.virtualLink}</a> : <p className="text-muted-foreground">Not specified</p>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, useParams, useRouter } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar as CalendarIcon, Clock, MapPin, Link as LinkIcon, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { ClubEvent } from '@/lib/types';
import { doc } from 'firebase/firestore';

const timezoneMap: { [key: string]: string } = {
  "America/New_York": "ET",
  "America/Chicago": "CT",
  "America/Denver": "MT",
  "America/Los_Angeles": "PT",
  "Europe/London": "GMT",
};

export default function ViewEventPage() {
    const params = useParams();
    const router = useRouter();
    const eventId = params.eventId as string;
    const firestore = useFirestore();

    const eventRef = useMemoFirebase(() => {
        if (!firestore || !eventId) return null;
        return doc(firestore, 'events', eventId);
    }, [firestore, eventId]);

    const { data: event, isLoading, error } = useDoc<ClubEvent>(eventRef);

    const formatTime = (time: string, timezone?: string) => {
        if (!time) return '';
        const [hourStr, minuteStr] = time.split(':');
        let hour = parseInt(hourStr, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12;
        hour = hour ? hour : 12; // the hour '0' should be '12'
        const formattedHour = hour.toString();
        const timezoneDisplay = timezone && timezoneMap[timezone] ? ` ${timezoneMap[timezone]}` : '';
        return `${formattedHour}:${minuteStr} ${ampm}${timezoneDisplay}`;
    };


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
                    <Button variant="outline" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Back</span>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-headline font-bold text-foreground">
                            {event.title}
                        </h1>
                        <p className="text-muted-foreground">Event Details for {event.clubName}</p>
                    </div>
                </div>
            </div>
        
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                <div className="lg:col-span-3 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Event Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{event.details || 'No details provided.'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Featured Podcasts</CardTitle>
                        </CardHeader>
                        <CardContent>
                           {event.podcastEpisodes && event.podcastEpisodes.length > 0 ? (
                                <div className="space-y-4">
                                    {event.podcastEpisodes.map((episode, index) => {
                                        const detailsUrl = `/podcasts/${episode.trackId}?collectionId=${episode.collectionId}`;
                                        return (
                                          <Link key={index} href={detailsUrl}>
                                            <div className="flex items-center gap-4 p-4 rounded-md border bg-muted/50 hover:bg-muted transition-colors">
                                                <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={80} height={80} className="rounded-md" />
                                                <div>
                                                    <h3 className="font-semibold">{episode.episodeTitle}</h3>
                                                    <p className="text-sm text-muted-foreground">{episode.podcastName}</p>
                                                </div>
                                            </div>
                                          </Link>
                                      );
                                    })}
                                </div>
                            ) : <p className="text-muted-foreground text-center py-4">No featured podcasts.</p>}
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-2 space-y-6">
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
                                    <p className="text-muted-foreground">{formatTime(event.time, event.timezone)}</p>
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

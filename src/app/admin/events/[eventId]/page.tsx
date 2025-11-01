
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useParams, notFound } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, MapPin, Edit, Trash2 } from 'lucide-react';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { ClubEvent } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { format } from 'date-fns';

export default function EditEventPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  const firestore = useFirestore();

  const eventRef = useMemoFirebase(() => {
    if (!firestore || !eventId) return null;
    return doc(firestore, 'events', eventId);
  }, [firestore, eventId]);
  
  const { data: event, isLoading, error } = useDoc<ClubEvent>(eventRef);

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Loading event...</div>;
  }

  if (!event || error) {
    notFound();
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href="/admin/events">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Events</span>
                </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground truncate">
                {event.title}
              </h1>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline">
                    <Edit className="mr-2 h-4 w-4" /> Edit Event
                </Button>
                 <Button variant="destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Event
                </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Event Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{event.details || 'No additional details provided.'}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Podcast for Discussion</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <div className="flex items-center gap-4 p-3 rounded-md bg-muted/50 border">
                            <Image src={event.podcastArtworkUrl} alt={event.podcastTitle} width={60} height={60} className="rounded-lg" />
                            <div>
                                <p className="font-semibold">{event.podcastEpisodeTitle}</p>
                                <p className="text-sm text-muted-foreground">{event.podcastTitle}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Logistics</CardTitle>
                        <CardDescription>For <span className="font-semibold text-foreground">{event.clubName}</span></CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="flex items-start gap-4">
                            <Calendar className="h-5 w-5 mt-1 text-muted-foreground" />
                            <div>
                                <p className="font-medium">Date & Time</p>
                                <p className="text-muted-foreground">{event.date ? format(new Date(event.date.seconds * 1000), "EEEE, MMMM do, yyyy 'at' h:mm a") : 'Date TBD'}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <MapPin className="h-5 w-5 mt-1 text-muted-foreground" />
                             <div>
                                <p className="font-medium">Location</p>
                                <p className="text-muted-foreground">{event.location || 'Not specified'}</p>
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

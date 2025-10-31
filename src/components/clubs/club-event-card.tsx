'use client';

import type { ClubEvent } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';

export function ClubEventCard({ event }: { event: ClubEvent }) {
  const eventDate = event.date?.seconds ? new Date(event.date.seconds * 1000) : new Date();
  
  return (
    <Card className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-[120px_1fr] gap-4">
            <div className="relative h-32 md:h-full w-full md:w-auto">
                 <Image src={event.podcastArtworkUrl} alt={event.podcastTitle} fill className="object-cover" />
            </div>
            <div className="p-4 sm:p-6 grid">
                <div>
                    <p className="text-sm font-semibold text-primary">{format(eventDate, "EEEE, MMMM do")}</p>
                    <h3 className="text-xl font-bold font-headline">{event.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">Discussing: <span className="font-medium text-foreground">{event.podcastEpisodeTitle}</span></p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-3">
                        <div className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{format(eventDate, "h:mm a")}</div>
                        <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{event.location || 'TBD'}</div>
                    </div>
                </div>
                <div className="self-end pt-4">
                    <Button variant="secondary">View Details</Button>
                </div>
            </div>
        </div>
    </Card>
  );
}


'use client';

import type { ClubEvent } from '@/lib/types';
import { format } from 'date-fns';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar, MapPin } from 'lucide-react';

type ClubEventCardProps = {
  event: ClubEvent;
};

export function ClubEventCard({ event }: ClubEventCardProps) {
  const eventDate = event.date?.seconds
    ? new Date(event.date.seconds * 1000)
    : new Date(); // Fallback to now if date is not available

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardContent className="p-0 flex">
        <div className="relative w-24 h-24 flex-shrink-0">
          <Image
            src={event.podcastArtworkUrl}
            alt={event.podcastTitle}
            fill
            className="object-cover"
          />
        </div>
        <div className="p-4 flex flex-col justify-center">
            <h3 className="font-semibold text-md leading-tight">{event.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-1">{event.podcastEpisodeTitle}</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    <span>{format(eventDate, "EEE, MMM d, yyyy 'at' h:mm a")}</span>
                </div>
                {event.location && (
                    <div className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" />
                        <span>{event.location}</span>
                    </div>
                )}
            </div>
        </div>
      </CardContent>
    </Card>
  );
}


'use client';

import type { ClubEvent } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Calendar, Clock, MapPin, Link as LinkIcon } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface UpcomingEventCardProps {
  event: ClubEvent;
}

export function UpcomingEventCard({ event }: UpcomingEventCardProps) {
  return (
    <Card className="p-4 flex items-start justify-between">
        <div className="flex items-start gap-4">
            {event.podcastEpisodes && event.podcastEpisodes.length > 0 && (
                <Image 
                    src={event.podcastEpisodes[0].artworkUrl} 
                    alt={event.podcastEpisodes[0].podcastName || ''}
                    width={72}
                    height={72}
                    className="rounded-md w-18 h-18"
                />
            )}
            <div>
                <h3 className="font-semibold text-lg">{event.title}</h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                    <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> {new Date(event.date.seconds * 1000).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4"/> {event.time}</span>
                </div>
                 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                    {event.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4"/> {event.location}</span>}
                    {event.virtualLink && <span className="flex items-center gap-1.5"><LinkIcon className="w-4 h-4"/> Online</span>}
                </div>
            </div>
        </div>
        <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
                <Link href={`/events/${event.id}`}>View Details <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
        </div>
    </Card>
  );
}

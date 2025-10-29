
'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useClubs } from '@/context/clubs-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { format } from 'date-fns';
import { CalendarOff, ChevronRight } from 'lucide-react';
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

export function ViewEventsList() {
  const { clubs } = useClubs();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const allEvents = useMemo(() => {
    return clubs.flatMap(club => club.events.map(event => ({ ...event, clubName: club.name })))
      .sort((a,b) => b.date.getTime() - a.date.getTime());
  }, [clubs]);

  if (allEvents.length === 0) {
    return (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <CalendarOff className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-xl font-semibold mt-4">No Events Scheduled</p>
            <p className="text-muted-foreground mt-2">Create an event to get started.</p>
        </div>
    )
  }


  return (
    <Card>
      <CardHeader>
        <CardTitle>All Scheduled Events</CardTitle>
        <CardDescription>
          Here are all the upcoming and past events for your clubs. Click an event to view details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          {allEvents.map((event) => (
            <Link key={event.id} href={`/admin/events/${event.id}`} className="block transition-colors hover:bg-muted/50">
              <div className="py-4 px-2 grid grid-cols-[1fr_auto] items-center gap-4">
                  <div>
                    <p className="font-semibold text-lg">{event.title}</p>
                    <p className="text-sm text-muted-foreground">
                      For <span className="font-medium text-foreground">{event.clubName}</span> on {isClient ? format(event.date, "EEEE, MMMM do, yyyy 'at' h:mm a") : format(event.date, "EEEE, MMMM do, yyyy")}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}


'use client';

import { useMemo, useState, useEffect } from 'react';
import { useClubs } from '@/context/clubs-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { format } from 'date-fns';
import { Pencil, Trash2, CalendarOff } from 'lucide-react';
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
import Link from 'next/link';

export function ViewEventsList() {
  const { clubs } = useClubs();
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const allEvents = useMemo(() => {
    // In a real app, this would be a single fetch. Here we aggregate from clubs.
    return clubs.flatMap(club => {
      // For now, we only have one event per club in the mock data.
      return {
        ...club.nextEvent,
        clubName: club.name,
        clubId: club.id,
        // Creating a unique ID for the event
        eventId: `${club.id}-${club.nextEvent.title.replace(/\s+/g, '-')}`
      };
    }).sort((a,b) => b.date.getTime() - a.date.getTime());
  }, [clubs]);

  const handleCancelEvent = (eventId: string, eventTitle: string) => {
    // This would call a function to delete the event from the database
    console.log(`Cancelling event: ${eventId}`);
    toast({
        variant: 'destructive',
        title: 'Event Cancelled',
        description: `The event "${eventTitle}" has been cancelled.`,
    });
  }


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
          Here are all the upcoming and past events for your clubs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          {allEvents.map((event) => (
            <div key={event.eventId} className="py-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="md:col-span-2">
                <p className="font-semibold text-lg">{event.title}</p>
                <p className="text-sm text-muted-foreground">
                  For <span className="font-medium text-foreground">{event.clubName}</span> on {isClient ? format(event.date, "EEEE, MMMM do, yyyy 'at' h:mm a") : format(event.date, "EEEE, MMMM do, yyyy")}
                </p>
              </div>
              <div className="flex items-center justify-start md:justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/events/${event.eventId}`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                    </Link>
                </Button>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will permanently cancel the event <span className="font-bold">"{event.title}"</span>. This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Keep Event</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleCancelEvent(event.eventId, event.title)}>
                                Yes, Cancel Event
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}


'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club, ClubEvent } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CreateEventDialog } from '@/components/admin/create-event-dialog';
import { ViewEventsList } from '@/components/admin/view-events-list';

export default function EventsPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [selectedClubId, setSelectedClubId] = useState<string>('');

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading: isLoadingClubs } = useCollection<Club>(ownedClubsQuery);

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || !selectedClubId) return null;
    return query(collection(firestore, 'events'), where('clubId', '==', selectedClubId));
  }, [firestore, selectedClubId]);

  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  useEffect(() => {
    if (ownedClubs && ownedClubs.length > 0 && !selectedClubId) {
      setSelectedClubId(ownedClubs[0].id);
    }
  }, [ownedClubs, selectedClubId]);

  const selectedClub = useMemo(() => {
    return ownedClubs?.find(club => club.id === selectedClubId);
  }, [ownedClubs, selectedClubId]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Admin</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Manage Events
            </h1>
          </div>

          {isLoadingClubs && <p>Loading clubs...</p>}

          {!isLoadingClubs && ownedClubs && ownedClubs.length > 0 ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                    <CardTitle>Select a Club</CardTitle>
                    <CardDescription>Choose which club you want to manage events for.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-4 items-center">
                   <Select value={selectedClubId} onValueChange={setSelectedClubId}>
                        <SelectTrigger className="w-full sm:w-[300px]">
                        <SelectValue placeholder="Select a club..." />
                        </SelectTrigger>
                        <SelectContent>
                        {ownedClubs.map(club => (
                            <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                   {selectedClub && (
                        <CreateEventDialog club={selectedClub} />
                   )}
                </CardContent>
              </Card>

              {selectedClubId && (
                <ViewEventsList clubId={selectedClubId} events={events || []} isLoading={isLoadingEvents} />
              )}
            </div>
          ) : (
            !isLoadingClubs && (
              <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <p className="text-xl font-semibold mt-4">No Clubs Found</p>
                <p className="text-muted-foreground mt-2">You do not own any clubs to manage events for.</p>
              </div>
            )
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

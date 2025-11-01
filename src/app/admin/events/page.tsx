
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
import { Label } from '@/components/ui/label';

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
          <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
                <Button asChild variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                <Link href="/admin">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Admin</span>
                </Link>
                </Button>
                <h1 className="text-3xl font-headline font-bold text-foreground">
                Manage Events
                </h1>
            </div>
             <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-2">
                <div className="grid w-full sm:w-auto gap-1.5">
                    <Label htmlFor="club-select" className="sm:hidden">Select a Club</Label>
                    <Select value={selectedClubId} onValueChange={setSelectedClubId}>
                        <SelectTrigger className="w-full sm:w-[250px]" id="club-select">
                        <SelectValue placeholder="Select a club..." />
                        </SelectTrigger>
                        <SelectContent>
                        {ownedClubs && ownedClubs.map(club => (
                            <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
                {selectedClub && (
                    <CreateEventDialog club={selectedClub} />
                )}
            </div>
          </div>

          {isLoadingClubs && <p>Loading clubs...</p>}

          {!isLoadingClubs && ownedClubs && ownedClubs.length > 0 ? (
            <div>
              {selectedClubId ? (
                <ViewEventsList clubId={selectedClubId} events={events || []} isLoading={isLoadingEvents} />
              ) : (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <p className="text-xl font-semibold mt-4">Select a Club</p>
                    <p className="text-muted-foreground mt-2">Please select a club from the dropdown to manage its events.</p>
                </div>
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

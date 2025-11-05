
'use client';

import { useState, useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import Link from "next/link";
import { ArrowLeft, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClubCard } from '@/components/dashboard/club-card';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club, ClubEvent } from '@/lib/types';


export default function FindClubPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [searchName, setSearchName] = useState('');
  const [searchLocation, setSearchLocation] = useState('');

  // Query for all public clubs or private clubs with a public card.
  const discoverableClubsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'clubs'), where('visibility', '==', 'public'));
  }, [firestore]);
  
  const publicPrivateClubsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'clubs'),
      where('visibility', '==', 'private'),
      where('publicCard', '==', true)
    );
  }, [firestore]);

  const { data: publicClubs, isLoading: isLoadingPublic } = useCollection<Club>(discoverableClubsQuery);
  const { data: publicPrivateClubs, isLoading: isLoadingPrivate } = useCollection<Club>(publicPrivateClubsQuery);

  const allDiscoverableClubs = useMemo(() => {
    const clubsMap = new Map<string, Club>();
    (publicClubs || []).forEach(club => clubsMap.set(club.id, club));
    (publicPrivateClubs || []).forEach(club => clubsMap.set(club.id, club));
    return Array.from(clubsMap.values());
  }, [publicClubs, publicPrivateClubs]);


  const discoverableClubIds = useMemo(() => allDiscoverableClubs?.map(club => club.id) || [], [allDiscoverableClubs]);

  const allEventsQuery = useMemoFirebase(() => {
    if (!firestore || discoverableClubIds.length === 0) return null;
    // Firestore 'in' queries are limited to 30 items. For a larger scale app, this would need pagination.
    return query(collection(firestore, 'events'), where('clubId', 'in', discoverableClubIds.slice(0, 30)));
  }, [firestore, discoverableClubIds]);

  const { data: allEvents, isLoading: isLoadingEvents } = useCollection<ClubEvent>(allEventsQuery);


  const filteredClubs = useMemo(() => {
    return (allDiscoverableClubs || []).filter(club => {
      const nameMatch = club.name.toLowerCase().includes(searchName.toLowerCase());
      const locationMatch = club.location.toLowerCase().includes(searchLocation.toLowerCase());
      return nameMatch && locationMatch;
    });
  }, [allDiscoverableClubs, searchName, searchLocation]);
  
  const isLoading = isLoadingPublic || isLoadingPrivate || isLoadingEvents;

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
               <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href="/">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Dashboard</span>
                </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Find a Club
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Search by club name..."
                        className="pl-10"
                        value={searchName}
                        onChange={(e) => setSearchName(e.target.value)}
                    />
                </div>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Search by location..."
                        className="pl-10"
                        value={searchLocation}
                        onChange={(e) => setSearchLocation(e.target.value)}
                    />
                </div>
            </div>

            {isLoading ? <p>Loading clubs...</p> : (
              filteredClubs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredClubs.map((club) => {
                       const userRole = (user && club.members && club.members[user.uid])
                        ? club.ownerId === user.uid ? 'owner' : 'member'
                        : undefined;
                      return <ClubCard key={club.id} club={club} events={allEvents || []} userRole={userRole} />;
                    })}
                  </div>
              ) : (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                    <p className="text-xl font-semibold mt-4">No Clubs Found</p>
                    <p className="text-muted-foreground mt-2">
                        No clubs matched your search. Try a different search or create your own club!
                    </p>
                </div>
              )
            )}

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

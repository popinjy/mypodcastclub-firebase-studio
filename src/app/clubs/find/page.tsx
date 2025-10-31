
'use client';

import { useState, useMemo } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Search, Compass, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from "firebase/firestore";
import type { Club } from '@/lib/types';
import { Button } from "@/components/ui/button";

export default function FindClubPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [searchName, setSearchName] = useState('');
  const [searchLocation, setSearchLocation] = useState('');

  const publicClubsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // This query now runs for all users, authenticated or not.
    return query(collection(firestore, 'clubs'), where('visibility', '==', 'public'));
  }, [firestore]);

  const { data: publicClubs, isLoading: isLoadingClubs } = useCollection<Club>(publicClubsQuery);

  const filteredClubs = useMemo(() => {
    if (!publicClubs) return [];
    return publicClubs.filter(club =>
        club.name.toLowerCase().includes(searchName.toLowerCase()) &&
        (club.location || '').toLowerCase().includes(searchLocation.toLowerCase()) &&
        // Also filter out clubs the user is already in if they are logged in
        !(user && club.members && club.members[user.uid])
    );
  }, [publicClubs, searchName, searchLocation, user]);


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

             <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search by name..."
                    className="pl-10"
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                />
                </div>
                <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder-="Search by location..."
                    className="pl-10"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                />
                </div>
            </div>

            {isLoadingClubs ? <p>Loading clubs...</p> : (
              filteredClubs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredClubs.map((club) => (
                      <ClubCard key={club.id} club={club} />
                    ))}
                  </div>
              ) : (
                  <Card className="flex flex-col items-center justify-center p-8 text-center">
                      <CardContent className="p-0">
                          <Compass className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h3 className="text-lg font-semibold">No public clubs found.</h3>
                          <p className="text-muted-foreground mt-2">
                              Try adjusting your search or check back later for new clubs.
                          </p>
                      </CardContent>
                  </Card>
              )
            )}
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

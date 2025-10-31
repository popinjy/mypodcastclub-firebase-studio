
'use client';

import { useState, useMemo } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { CreateClubDialog } from "@/components/dashboard/create-club-dialog";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowRight, Search, Loader2, Compass } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from "firebase/firestore";
import type { Club, ClubEvent } from '@/lib/types';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [myClubsSearchName, setMyClubsSearchName] = useState('');
  const [myClubsSearchLocation, setMyClubsSearchLocation] = useState('');

  const myClubsQuery = useMemoFirebase(() => {
    if (isUserLoading || !user || !firestore) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [isUserLoading, firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);

  const myClubIds = useMemo(() => myClubs?.map(c => c.id) || [], [myClubs]);

  const upcomingEventsQuery = useMemoFirebase(() => {
    if (isUserLoading || !firestore || myClubIds.length === 0) return null;
    const now = new Date();
    return query(collection(firestore, 'events'), where('clubId', 'in', myClubIds), where('date', '>=', now), orderBy('date', 'asc'));
  }, [isUserLoading, firestore, myClubIds]);
  const { data: upcomingEvents, isLoading: isLoadingEvents } = useCollection<ClubEvent>(upcomingEventsQuery);


  const myFilteredClubs = (myClubs || []).filter(club =>
    club.name.toLowerCase().includes(myClubsSearchName.toLowerCase()) &&
    club.location.toLowerCase().includes(myClubsSearchLocation.toLowerCase())
  );
  
  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                My Clubs
              </h1>
              <div className="flex items-center gap-2">
                <Button variant="outline" asChild>
                    <Link href="/clubs/find">
                        <Compass className="mr-2 h-4 w-4" />
                        Find a Club
                    </Link>
                </Button>
                <CreateClubDialog allClubs={myClubs || []} />
              </div>
            </div>
            
             <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search my clubs by name..."
                    className="pl-10"
                    value={myClubsSearchName}
                    onChange={(e) => setMyClubsSearchName(e.target.value)}
                />
                </div>
                <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search by location..."
                    className="pl-10"
                    value={myClubsSearchLocation}
                    onChange={(e) => setMyClubsSearchLocation(e.target.value)}
                />
                </div>
            </div>

            {isLoadingClubs ? <p>Loading clubs...</p> : (
              myFilteredClubs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {myFilteredClubs.map((club) => {
                      const userRole = club.ownerId === user?.uid ? 'owner' : 'member';
                      return <ClubCard key={club.id} club={club} userRole={userRole} />;
                  })}
                  </div>
              ) : (
                  <Card className="flex flex-col items-center justify-center p-8 text-center">
                      <CardContent className="p-0">
                          <h3 className="text-lg font-semibold">You haven't joined any clubs yet.</h3>
                          <p className="text-muted-foreground mt-2">
                              Click "Find a Club" to discover new communities.
                          </p>
                      </CardContent>
                  </Card>
              )
            )}

            <div>
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Upcoming Events</h2>
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {isLoadingEvents ? <div className="p-4 text-center text-muted-foreground">Loading events...</div> : (
                      upcomingEvents && upcomingEvents.length > 0 ? (
                        upcomingEvents.slice(0,3).map((event) => (
                          <Link href={`/clubs/${event.clubId}`} key={event.id} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                            <div>
                              <p className="font-semibold">{event.title}</p>
                              <p className="text-sm text-muted-foreground">{event.clubName}</p>
                            </div>
                            <div className="text-right flex items-center gap-4">
                                {event.date && <span className="text-sm text-muted-foreground">{format(new Date(event.date.seconds * 1000), "MMM d, yyyy")}</span>}
                                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          </Link>
                        ))
                      ) : (
                          <div className="p-4 text-center text-muted-foreground">
                              No upcoming events.
                          </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

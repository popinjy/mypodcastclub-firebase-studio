
'use client';

import { useState, useMemo } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { CreateClubDialog } from "@/components/dashboard/create-club-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Compass, Search, LogIn, Users, CalendarOff, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from "firebase/firestore";
import type { Club, ClubEvent } from '@/lib/types';
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const [myClubsSearchName, setMyClubsSearchName] = useState('');
  const [myClubsSearchLocation, setMyClubsSearchLocation] = useState('');

  const myClubsQuery = useMemoFirebase(() => {
    if (isUserLoading || !user || !firestore) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [isUserLoading, firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);

  const myClubIds = useMemo(() => myClubs?.map(c => c.id) || [], [myClubs]);

  const upcomingEventsQuery = useMemoFirebase(() => {
    if (!firestore || myClubIds.length === 0) return null;
    return query(
      collection(firestore, 'events'), 
      where('clubId', 'in', myClubIds),
      where('date', '>=', new Date()),
      orderBy('date', 'asc')
    );
  }, [firestore, myClubIds]);
  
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

            {(isUserLoading || isLoadingClubs) ? <p>Loading clubs...</p> : (
              !user ? (
                 <Card className="flex flex-col items-center justify-center p-8 text-center">
                      <CardContent className="p-0 space-y-4">
                          <LogIn className="mx-auto h-12 w-12 text-muted-foreground" />
                          <h3 className="text-lg font-semibold">Log in to see your clubs.</h3>
                          <p className="text-muted-foreground mt-2">
                              Once you log in, any clubs you've joined will appear here.
                          </p>
                           <Button asChild className="mt-4">
                              <Link href="/login">Log In</Link>
                           </Button>
                      </CardContent>
                  </Card>
              ) : myFilteredClubs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {myFilteredClubs.map((club) => {
                      const userRole = club.ownerId === user?.uid ? 'owner' : 'member';
                      return <ClubCard key={club.id} club={club} userRole={userRole} />;
                    })}
                  </div>
              ) : (
                  <Card className="flex flex-col items-center justify-center p-8 text-center">
                      <CardContent className="p-0 space-y-4">
                          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                          <h3 className="text-lg font-semibold">You haven't joined any clubs yet.</h3>
                          <p className="text-muted-foreground mt-2">
                              Click "Find a Club" to discover new communities and join the conversation.
                          </p>
                           <Button asChild className="mt-4">
                              <Link href="/clubs/find">Find a Club</Link>
                           </Button>
                      </CardContent>
                  </Card>
              )
            )}

            <div>
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Upcoming Events</h2>
               <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {isLoadingEvents && <div className="p-4">Loading events...</div>}
                    {!isLoadingEvents && upcomingEvents && upcomingEvents.length > 0 ? (
                        upcomingEvents.map(event => (
                            <Link key={event.id} href={`/my-clubs/${event.clubId}`} className="block transition-colors hover:bg-muted/50">
                                <div className="py-4 px-4 grid grid-cols-[auto_1fr_auto] items-center gap-4">
                                    <div className="text-center w-16">
                                        <div className="text-sm font-bold text-primary uppercase">{format(new Date(event.date.seconds * 1000), "MMM")}</div>
                                        <div className="text-2xl font-bold">{format(new Date(event.date.seconds * 1000), "d")}</div>
                                    </div>
                                    <div>
                                        <p className="font-semibold">{event.title}</p>
                                        <p className="text-sm text-muted-foreground">For {event.clubName}</p>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                </div>
                            </Link>
                        ))
                    ) : (
                        !isLoadingEvents && (
                            <div className="p-6 text-center text-muted-foreground flex flex-col items-center gap-4">
                                <CalendarOff className="h-10 w-10" />
                                <div>
                                    <p className="font-medium">No upcoming events.</p>
                                    <p className="text-sm">Check back later or schedule a new event in the admin panel.</p>
                                </div>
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

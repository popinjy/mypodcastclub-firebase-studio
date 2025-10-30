
'use client';

import { useState } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { CreateClubDialog } from "@/components/dashboard/create-club-dialog";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from "firebase/firestore";
import type { Club } from '@/lib/types';

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [myClubsSearchName, setMyClubsSearchName] = useState('');
  const [myClubsSearchLocation, setMyClubsSearchLocation] = useState('');
  const [findClubsSearchName, setFindClubsSearchName] = useState('');
  const [findClubsSearchLocation, setFindClubsSearchLocation] = useState('');

  const clubsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'clubs');
  }, [firestore]);
  const { data: clubs, isLoading: isLoadingClubs } = useCollection<Club>(clubsQuery);

  const upcomingEventsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'events'), where('date', '>=', new Date()));
  }, [firestore]);
  const { data: upcomingEvents, isLoading: isLoadingEvents } = useCollection<any>(upcomingEventsQuery);


  const myFilteredClubs = (clubs || []).filter(club =>
    club.isMember &&
    club.name.toLowerCase().includes(myClubsSearchName.toLowerCase()) &&
    club.location.toLowerCase().includes(myClubsSearchLocation.toLowerCase())
  );
  
  const publicClubs = (clubs || []).filter(club => club.visibility === 'public');

  const findFilteredClubs = publicClubs.filter(club => 
    club.name.toLowerCase().includes(findClubsSearchName.toLowerCase()) &&
    club.location.toLowerCase().includes(findClubsSearchLocation.toLowerCase())
  );

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Podcast Clubs
              </h1>
              <CreateClubDialog />
            </div>

            <Tabs defaultValue="my-clubs" className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-md">
                    <TabsTrigger value="my-clubs">My Clubs</TabsTrigger>
                    <TabsTrigger value="find-a-club">Find a Club</TabsTrigger>
                </TabsList>
                <TabsContent value="my-clubs" className="mt-6">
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
                                  <h3 className="text-lg font-semibold">No clubs found.</h3>
                                  <p className="text-muted-foreground mt-2">
                                      Try adjusting your search or joining a new club.
                                  </p>
                              </CardContent>
                          </Card>
                      )
                    )}
                </TabsContent>
                <TabsContent value="find-a-club" className="mt-6">
                     <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            placeholder="Search public clubs by name..."
                            className="pl-10"
                            value={findClubsSearchName}
                            onChange={(e) => setFindClubsSearchName(e.target.value)}
                        />
                        </div>
                        <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            placeholder="Search by location..."
                            className="pl-10"
                            value={findClubsSearchLocation}
                            onChange={(e) => setFindClubsSearchLocation(e.target.value)}
                        />
                        </div>
                    </div>
                     {isLoadingClubs ? <p>Loading clubs...</p> : (
                        findFilteredClubs.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                          {findFilteredClubs.map((club) => {
                              return <ClubCard key={club.id} club={club} />
                          })}
                          </div>
                      ) : (
                          <Card className="flex flex-col items-center justify-center p-8 text-center">
                              <CardContent className="p-0">
                                  <h3 className="text-lg font-semibold">No public clubs found.</h3>
                                  <p className="text-muted-foreground mt-2">
                                      Try adjusting your search or check back later.
                                  </p>
                              </CardContent>
                          </Card>
                      )
                     )}
                </TabsContent>
            </Tabs>
            

            <div>
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Upcoming Events</h2>
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {isLoadingEvents ? <div className="p-4 text-center text-muted-foreground">Loading events...</div> : (
                      upcomingEvents && upcomingEvents.length > 0 ? (
                        upcomingEvents.slice(0,3).map((event, index) => (
                          <Link href={`/clubs/${event.clubId}`} key={index} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                            <div>
                              <p className="font-semibold">{event.title}</p>
                              <p className="text-sm text-muted-foreground">{event.clubName}</p>
                            </div>
                            <div className="text-right flex items-center gap-4">
                                <span className="text-sm text-muted-foreground">{format(new Date(event.date.seconds * 1000), "MMM d, yyyy")}</span>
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

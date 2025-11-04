
'use client';

import { useState, useMemo } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { CreateClubDialog } from "@/components/dashboard/create-club-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Compass, Search, LogIn, Users, Calendar, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from "firebase/firestore";
import type { Club, ClubEvent } from '@/lib/types';
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const [myClubsSearchName, setMyClubsSearchName] = useState('');
  const [myClubsSearchLocation, setMyClubsSearchLocation] = useState('');

  // Query for clubs the user is a member or owner of
  const myClubsQuery = useMemoFirebase(() => {
    if (isUserLoading || !user || !firestore) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [isUserLoading, firestore, user]);

  // Query for clubs the user follows
  const followedClubsQuery = useMemoFirebase(() => {
    if (isUserLoading || !user || !firestore) return null;
    return query(collection(firestore, 'clubs'), where(`followers.${user.uid}`, '==', true));
  },[isUserLoading, firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);
  const { data: followedClubs, isLoading: isLoadingFollowedClubs } = useCollection<Club>(followedClubsQuery);
  
  // Combine and deduplicate clubs for the "My Clubs & Follows" section
  const allMyAssociatedClubs = useMemo(() => {
    const clubsMap = new Map<string, Club>();
    (myClubs || []).forEach(club => clubsMap.set(club.id, club));
    (followedClubs || []).forEach(club => {
        if (!clubsMap.has(club.id)) { // Don't add if they are already a member
            clubsMap.set(club.id, club);
        }
    });
    return Array.from(clubsMap.values());
  }, [myClubs, followedClubs]);
  
  const myMemberClubIds = useMemo(() => myClubs?.map(club => club.id) || [], [myClubs]);

  const allMyClubsEventsQuery = useMemoFirebase(() => {
    if (!firestore || myMemberClubIds.length === 0) return null;
    // Firestore 'in' queries are limited to 30 items.
    return query(collection(firestore, 'events'), where('clubId', 'in', myMemberClubIds));
  }, [firestore, myMemberClubIds]);
  
  const { data: allEvents, isLoading: isLoadingEvents } = useCollection<ClubEvent>(allMyClubsEventsQuery);
  
  const upcomingEvents = useMemo(() => {
    if (!allEvents) return [];
    return allEvents
      .filter(event => event.date && new Date(event.date.seconds * 1000) >= new Date())
      .sort((a, b) => a.date.seconds - b.date.seconds);
  }, [allEvents]);

  const myFilteredClubs = allMyAssociatedClubs.filter(club =>
    club.name.toLowerCase().includes(myClubsSearchName.toLowerCase()) &&
    club.location.toLowerCase().includes(myClubsSearchLocation.toLowerCase())
  );
  
  const isLoading = isUserLoading || isLoadingClubs || isLoadingFollowedClubs;

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                My Clubs & Follows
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

            {isLoading ? <p>Loading clubs...</p> : (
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
                      let userRole: 'owner' | 'member' | 'follower' | undefined;
                      if (user && myClubs?.some(c => c.id === club.id)) {
                          userRole = club.ownerId === user.uid ? 'owner' : 'member';
                      } else if (user && followedClubs?.some(c => c.id === club.id)) {
                          userRole = 'follower';
                      }
                      
                      const clubEvents = allEvents?.filter(e => e.clubId === club.id) || [];
                      
                      return <ClubCard key={club.id} club={club} events={clubEvents} userRole={userRole} />;
                    })}
                  </div>
              ) : (
                  <Card className="flex flex-col items-center justify-center p-8 text-center">
                      <CardContent className="p-0 space-y-4">
                          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                          <h3 className="text-lg font-semibold">You haven't joined or followed any clubs yet.</h3>
                          <p className="text-muted-foreground mt-2">
                              Click "Find a Club" to discover new communities.
                          </p>
                           <Button asChild className="mt-4">
                              <Link href="/clubs/find">Find a Club</Link>
                           </Button>
                      </CardContent>
                  </Card>
              )
            )}
            
            <div className="mt-8">
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Upcoming Events</h2>
                <Card>
                  <CardContent className="p-6">
                    {isLoadingEvents && <p>Loading events...</p>}
                    {!isLoadingEvents && upcomingEvents.length > 0 ? (
                      <div className="space-y-4">
                        {upcomingEvents.map(event => (
                          <div key={event.id} className="flex items-center justify-between p-4 rounded-lg border">
                            <div>
                              <p className="font-semibold">{event.title}</p>
                              <p className="text-sm text-muted-foreground">
                                {event.clubName} &middot; {new Date(event.date.seconds * 1000).toLocaleDateString()} at {event.time}
                              </p>
                            </div>
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/events/${event.id}`}>View Details <ArrowRight className="ml-2 h-4 w-4" /></Link>
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                       !isLoadingEvents && (
                         <div className="text-center text-muted-foreground">
                           No upcoming events for your clubs.
                         </div>
                       )
                    )}
                  </CardContent>
                </Card>
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}

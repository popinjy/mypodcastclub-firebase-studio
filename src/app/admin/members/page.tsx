'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Rss } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { MemberListItem } from '@/components/admin/member-list-item';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FollowerListItem } from '@/components/admin/follower-list-item';

export default function MembersPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [selectedClubId, setSelectedClubId] = useState<string>('');

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading } = useCollection<Club>(ownedClubsQuery);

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
              Manage Members
            </h1>
          </div>

          {isLoading && <p>Loading clubs...</p>}

          {!isLoading && ownedClubs && ownedClubs.length > 0 ? (
            <div className="space-y-4">
              <Select value={selectedClubId} onValueChange={setSelectedClubId}>
                <SelectTrigger className="w-full sm:w-[300px]">
                  <SelectValue placeholder="Select a club to manage..." />
                </SelectTrigger>
                <SelectContent>
                  {ownedClubs.map(club => (
                    <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedClub && (
                <Tabs defaultValue="members" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="members">
                      <Users className="mr-2 h-4 w-4" />
                      Members ({selectedClub.members ? Object.keys(selectedClub.members).length : 0})
                    </TabsTrigger>
                    <TabsTrigger value="followers">
                      <Rss className="mr-2 h-4 w-4" />
                      Followers ({selectedClub.followers ? Object.keys(selectedClub.followers).length : 0})
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="members" className="mt-4">
                    <Card>
                      <CardContent className="p-4 space-y-2">
                        {selectedClub.members && Object.keys(selectedClub.members).length > 0 ? (
                          Object.keys(selectedClub.members).map(memberId => (
                              <MemberListItem key={memberId} userId={memberId} club={selectedClub} />
                          ))
                        ) : (
                          <p className="text-center text-muted-foreground p-4">This club has no members.</p>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="followers" className="mt-4">
                    <Card>
                      <CardContent className="p-4 space-y-2">
                        {selectedClub.followers && Object.keys(selectedClub.followers).length > 0 ? (
                          Object.keys(selectedClub.followers).map(followerId => (
                              <FollowerListItem key={followerId} userId={followerId} club={selectedClub} />
                          ))
                        ) : (
                          <p className="text-center text-muted-foreground p-4">This club has no followers.</p>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              )}
            </div>
          ) : (
            !isLoading && (
              <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="text-xl font-semibold mt-4">No Clubs Found</p>
                <p className="text-muted-foreground mt-2">You do not own any clubs to manage members for.</p>
              </div>
            )
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

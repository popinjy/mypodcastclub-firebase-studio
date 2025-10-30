
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClubCard } from '@/components/dashboard/club-card';
import { Pencil } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, where, query } from 'firebase/firestore';
import type { Club } from '@/lib/types';


export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const myClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);


  if (isUserLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8">
            <p>Loading profile...</p>
          </main>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!user) {
    return (
        <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 text-center">
            <h1 className="text-2xl font-bold mb-4">Please log in</h1>
            <p className="text-muted-foreground">You need to be logged in to view your profile.</p>
          </main>
        </SidebarInset>
      </SidebarProvider>
    )
  }


  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="max-w-4xl mx-auto">
            <Card>
                <CardHeader className="flex flex-col items-center text-center space-y-4 p-8 bg-muted/30">
                    <div className="relative">
                        <Avatar className="h-24 w-24 border-4 border-background">
                            <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                            <AvatarFallback>{user.displayName?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <Button variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full">
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit Profile</span>
                        </Button>
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-3xl font-headline">{user.displayName || user.email}</CardTitle>
                        <CardDescription className="text-md">Welcome to your Clink Collective profile.</CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <h2 className="text-2xl font-headline font-bold text-foreground mb-4">
                        My Clubs ({myClubs?.length ?? 0})
                    </h2>
                     {isLoadingClubs && <p>Loading clubs...</p>}
                     {myClubs && myClubs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {myClubs.map((club) => {
                            const userRole = club.ownerId === user.uid ? 'owner' : 'member';
                            return <ClubCard key={club.id} club={club} userRole={userRole} />;
                        })}
                        </div>
                    ) : (
                        !isLoadingClubs && (
                            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                                <p className="text-xl font-semibold">You haven't joined any clubs yet.</p>
                                <p className="text-muted-foreground mt-2">Find a new club to join on the main dashboard.</p>
                                <Button asChild className="mt-4">
                                    <Link href="/">Find Clubs</Link>
                                </Button>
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

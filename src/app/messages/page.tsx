'use client';

import { useState, useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { MessageSquareDashed, Users, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { NewMessageDialog } from '@/components/messages/new-message-dialog';
import Link from 'next/link';

function ClubMessageCard({ club, userRole }: { club: Club, userRole: 'owner' | 'member' }) {
    return (
        <Card className="p-4">
            <div className="flex flex-col sm:flex-row items-start gap-4">
                <Image
                    src={club.imageUrl}
                    alt={club.name}
                    width={80}
                    height={80}
                    className="rounded-lg w-full sm:w-20 h-auto sm:h-20 object-cover"
                />
                <div className="flex-1">
                    <h3 className="font-headline text-xl font-semibold">{club.name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{club.description}</p>
                </div>
                <div className="flex flex-col gap-2 w-full sm:w-auto self-start sm:self-center">
                    {userRole === 'member' && (
                        <NewMessageDialog club={club} recipient="owner" triggerButtonText="Message Owner" />
                    )}
                     <NewMessageDialog club={club} recipient="all" triggerButtonText="Message All Members" />
                </div>
            </div>
        </Card>
    );
}


export default function MessagesPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const myClubsQuery = useMemoFirebase(() => {
        if (!user) return null;
        return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
    }, [firestore, user]);

    const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);
    
    const isLoading = isUserLoading || isLoadingClubs;

    if (isLoading) {
        return (
             <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8 flex justify-center items-center">
                        <Loader2 className="h-8 w-8 animate-spin" />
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
                        <h1 className="text-2xl font-bold">Please Log In</h1>
                        <p className="text-muted-foreground mt-2">You need to be logged in to view your messages.</p>
                         <Button asChild className="mt-4">
                            <Link href="/login">Log In</Link>
                         </Button>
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
                <main className="p-4 sm:p-6 lg:p-8">
                     <div className="flex items-center justify-between mb-8">
                        <h1 className="text-3xl font-headline font-bold text-foreground">
                            Club Messaging
                        </h1>
                    </div>

                    {myClubs && myClubs.length > 0 ? (
                        <div className="space-y-4 max-w-4xl mx-auto">
                            {myClubs.map(club => {
                                const userRole = club.ownerId === user.uid ? 'owner' : 'member';
                                return <ClubMessageCard key={club.id} club={club} userRole={userRole} />
                            })}
                        </div>
                    ) : (
                         <div className="text-center py-16 border-2 border-dashed rounded-lg max-w-4xl mx-auto">
                            <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="text-xl font-semibold mt-4">You're Not in Any Clubs</p>
                            <p className="text-muted-foreground mt-2">Join or create a club to start messaging.</p>
                             <Button asChild className="mt-4">
                                <Link href="/clubs/find">Find a Club</Link>
                             </Button>
                        </div>
                    )}
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

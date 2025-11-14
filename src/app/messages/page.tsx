'use client';

import { useState, useEffect, useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { MessageSquareDashed, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ClubList } from '@/components/messages/club-list';
import { ChatView } from '@/components/messages/chat-view';
import type { Club } from '@/lib/types';
import { createGroupConversation } from '@/ai/flows/create-group-conversation-flow';

export default function MessagesPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [selectedClub, setSelectedClub] = useState<Club | null>(null);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

    const myClubsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
    }, [firestore, user]);

    const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);

    // Effect to select the first club by default
    useEffect(() => {
        if (!selectedClub && myClubs && myClubs.length > 0) {
            setSelectedClub(myClubs[0]);
        }
    }, [myClubs, selectedClub]);
    
    const isLoading = isUserLoading || isLoadingClubs;

    // When a club is selected, ensure its group chat exists and set it as active
    useEffect(() => {
        const setupConversation = async () => {
            if (selectedClub && firestore) {
                if (selectedClub.groupConversationId) {
                    setSelectedConversationId(selectedClub.groupConversationId);
                } else {
                    // Use the new server-side flow to create/get the conversation
                    const plainClub = {
                        id: selectedClub.id,
                        name: selectedClub.name,
                        imageUrl: selectedClub.imageUrl,
                        members: selectedClub.members,
                    };
                    const result = await createGroupConversation(plainClub);
                    if (result.conversationId) {
                        setSelectedConversationId(result.conversationId);
                        // Optional: Update the local state to prevent re-running this.
                        // This assumes the Firestore listener will eventually update the club object.
                        setSelectedClub(prev => prev ? {...prev, groupConversationId: result.conversationId} : null);
                    }
                }
            } else {
                setSelectedConversationId(null);
            }
        };

        setupConversation();
    }, [selectedClub, firestore]);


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
                <main className="h-[calc(100vh-4rem)] flex">
                     <div className="w-full sm:w-60 md:w-80 border-r h-full flex flex-col">
                        <ClubList 
                            clubs={myClubs || []}
                            isLoading={isLoadingClubs}
                            onSelectClub={setSelectedClub} 
                            selectedClubId={selectedClub?.id || null} 
                        />
                     </div>
                     <div className="flex-1 h-full">
                        {selectedConversationId ? (
                            <ChatView conversationId={selectedConversationId} currentUserId={user.uid} />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center p-8">
                                <MessageSquareDashed className="h-16 w-16 text-muted-foreground" />
                                <h2 className="mt-6 text-xl font-semibold">Select a club</h2>
                                <p className="mt-2 text-muted-foreground">Choose a club from the list to start chatting with its members.</p>
                            </div>
                        )}
                     </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

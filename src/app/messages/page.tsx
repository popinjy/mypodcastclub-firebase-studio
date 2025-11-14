'use client';

import { useState, useMemo, useEffect } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { LogIn, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ClubList } from '@/components/messages/club-list';
import { ConversationList } from '@/components/messages/conversation-list';
import { ChatView } from '@/components/messages/chat-view';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';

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

    const handleSelectClub = (club: Club) => {
        setSelectedClub(club);
        setSelectedConversationId(null); // Reset conversation when club changes
    }

    if (isUserLoading) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="h-[calc(100vh-4rem)] flex items-center justify-center">
                        <p>Loading user...</p>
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
                    <main className="h-[calc(100vh-4rem)] flex items-center justify-center">
                        <div className="text-center">
                            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h2 className="mt-6 text-xl font-semibold">Log in to view your messages</h2>
                            <Button asChild className="mt-4">
                                <Link href="/login?redirect=/messages">
                                    <LogIn className="mr-2 h-4 w-4" />
                                    Log In
                                </Link>
                            </Button>
                        </div>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="h-[calc(100vh-4rem)]">
                    <ResizablePanelGroup direction="horizontal" className="h-full w-full">
                        <ResizablePanel defaultSize={25} minSize={20} maxSize={30}>
                            <ClubList
                                clubs={myClubs || []}
                                isLoading={isLoadingClubs}
                                selectedClubId={selectedClub?.id || null}
                                onSelectClub={handleSelectClub}
                            />
                        </ResizablePanel>
                        <ResizableHandle withHandle />
                        <ResizablePanel defaultSize={30} minSize={25} maxSize={40}>
                           <ConversationList
                                userId={user.uid}
                                club={selectedClub}
                                selectedConversationId={selectedConversationId}
                                onSelectConversation={setSelectedConversationId}
                           />
                        </ResizablePanel>
                        <ResizableHandle withHandle />
                        <ResizablePanel defaultSize={45}>
                            {selectedConversationId ? (
                                <ChatView 
                                    conversationId={selectedConversationId} 
                                    currentUserId={user.uid} 
                                />
                            ) : (
                                <div className="h-full flex items-center justify-center text-center p-8">
                                    <div>
                                        <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
                                        <h2 className="mt-6 text-xl font-semibold">Select a conversation</h2>
                                        <p className="mt-2 text-muted-foreground">Choose a club to see its group chat.</p>
                                    </div>
                                </div>
                            )}
                        </ResizablePanel>
                    </ResizablePanelGroup>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

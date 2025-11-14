
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club, Conversation } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { LogIn, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ClubList } from '@/components/messages/club-list';
import { ChatView } from '@/components/messages/chat-view';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { getOrCreateGroupConversation } from '@/lib/conversations';

export default function MessagesPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [selectedClub, setSelectedClub] = useState<Club | null>(null);
    const [conversationId, setConversationId] = useState<string | null>(null);
    const [isCreatingConvo, setIsCreatingConvo] = useState(false);

    const myClubsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
    }, [firestore, user]);

    const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);
    
    // When a club is selected, find or create its group conversation
    useEffect(() => {
      const setupConversation = async () => {
        if (firestore && selectedClub) {
          // If the chat is already enabled and we have the ID, use it.
          if (selectedClub.messagingEnabled && selectedClub.groupConversationId) {
            setConversationId(selectedClub.groupConversationId);
          } else if (selectedClub.messagingEnabled) {
            // If messaging is enabled but there's no ID (e.g., older club), create it.
            setIsCreatingConvo(true);
            const newConvoId = await getOrCreateGroupConversation(firestore, selectedClub);
            setConversationId(newConvoId);
            setIsCreatingConvo(false);
          } else {
            // No messaging for this club.
            setConversationId(null);
          }
        } else {
          setConversationId(null);
        }
      };
      setupConversation();
    }, [selectedClub, firestore]);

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
    
    const renderChatContent = () => {
        if (!selectedClub) {
            return (
                <div className="h-full flex items-center justify-center text-center p-8">
                    <div>
                        <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h2 className="mt-6 text-xl font-semibold">Select a Club</h2>
                        <p className="mt-2 text-muted-foreground">Choose a club from the list to view its messages.</p>
                    </div>
                </div>
            )
        }

        if (isCreatingConvo) {
            return (
                <div className="h-full flex items-center justify-center text-center p-8">
                    <p>Setting up chat...</p>
                </div>
            )
        }

        if (selectedClub && !selectedClub.messagingEnabled) {
            return (
                <div className="h-full flex items-center justify-center text-center p-8">
                    <h2 className="text-xl font-semibold">Messaging Not Enabled</h2>
                    <p className="mt-2 text-muted-foreground">The owner has not enabled messaging for this club.</p>
                </div>
            )
        }

        if (conversationId) {
            return <ChatView conversationId={conversationId} currentUserId={user.uid} />;
        }

        return (
             <div className="h-full flex items-center justify-center text-center p-8">
                <h2 className="text-xl font-semibold">No Conversation</h2>
                <p className="mt-2 text-muted-foreground">Could not load the conversation for this club.</p>
            </div>
        );
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="h-[calc(100vh-4rem)]">
                    <ResizablePanelGroup direction="horizontal" className="h-full w-full">
                        <ResizablePanel defaultSize={30} minSize={25} maxSize={40}>
                            <ClubList
                                clubs={myClubs || []}
                                isLoading={isLoadingClubs}
                                selectedClubId={selectedClub?.id || null}
                                onSelectClub={setSelectedClub}
                            />
                        </ResizablePanel>
                        <ResizableHandle withHandle />
                        <ResizablePanel defaultSize={70}>
                           {renderChatContent()}
                        </ResizablePanel>
                    </ResizablePanelGroup>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

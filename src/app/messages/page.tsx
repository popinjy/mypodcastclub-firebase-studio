'use client';

import { useState } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useUser } from '@/firebase';
import { Card } from '@/components/ui/card';
import { MessageSquareDashed, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ConversationList } from '@/components/messages/conversation-list';
import { ChatView } from '@/components/messages/chat-view';
import { ClubList } from '@/components/messages/club-list';
import type { Club } from '@/lib/types';

export default function MessagesPage() {
    const { user, isUserLoading } = useUser();
    const [selectedClub, setSelectedClub] = useState<Club | null>(null);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    
    const isLoading = isUserLoading;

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
                     <div className="w-full sm:w-60 md:w-72 border-r h-full flex flex-col">
                        <ClubList userId={user.uid} onSelectClub={setSelectedClub} selectedClubId={selectedClub?.id || null} />
                     </div>
                     <Card className="w-full sm:w-80 md:w-96 border-r rounded-none h-full">
                        <ConversationList 
                            userId={user.uid}
                            club={selectedClub}
                            selectedConversationId={selectedConversationId}
                            onSelectConversation={setSelectedConversationId}
                        />
                     </Card>
                     <div className="flex-1 h-full">
                        {selectedConversationId ? (
                            <ChatView conversationId={selectedConversationId} currentUserId={user.uid} />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center p-8">
                                <MessageSquareDashed className="h-16 w-16 text-muted-foreground" />
                                <h2 className="mt-6 text-xl font-semibold">Select a conversation</h2>
                                <p className="mt-2 text-muted-foreground">Choose a club and a conversation to start chatting.</p>
                            </div>
                        )}
                     </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

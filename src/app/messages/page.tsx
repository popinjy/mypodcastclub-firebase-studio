
'use client';

import { useState, useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useUser } from '@/firebase';
import { ConversationList } from '@/components/messages/conversation-list';
import { ChatView } from '@/components/messages/chat-view';
import { Card } from '@/components/ui/card';
import { MessageSquareDashed } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function MessagesPage() {
    const { user } = useUser();
    const router = useRouter();
    const searchParams = useSearchParams();
    
    // The active conversation can be controlled by a URL query parameter
    const initialConversationId = searchParams.get('id');
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(initialConversationId);

    const handleSelectConversation = (conversationId: string) => {
        setSelectedConversationId(conversationId);
        // Update URL without a full page reload
        router.push(`/messages?id=${conversationId}`);
    };

    if (!user) {
        // You can add a loading state or a redirect to login here
        return (
             <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8">
                        <p>Please log in to view your messages.</p>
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
                <main className="h-[calc(100vh-4rem)] overflow-hidden">
                    <div className="h-full grid grid-cols-1 md:grid-cols-[300px_1fr] lg:grid-cols-[350px_1fr]">
                        <div className="h-full border-r">
                           <ConversationList 
                                userId={user.uid}
                                selectedConversationId={selectedConversationId}
                                onSelectConversation={handleSelectConversation}
                           />
                        </div>
                        <div className="h-full">
                            {selectedConversationId ? (
                                <ChatView 
                                    key={selectedConversationId} // Re-mounts component when conversation changes
                                    conversationId={selectedConversationId} 
                                    currentUserId={user.uid}
                                />
                            ) : (
                                <div className="h-full flex items-center justify-center bg-muted/50">
                                    <div className="text-center">
                                        <MessageSquareDashed className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                                        <h2 className="text-xl font-semibold">Select a conversation</h2>
                                        <p className="text-muted-foreground mt-1">Choose a conversation from the left to start chatting.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, orderBy, doc, writeBatch, serverTimestamp, getDocs } from 'firebase/firestore';
import type { Conversation, UserProfile, Club } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { CardHeader, CardTitle, CardDescription } from '../ui/card';
import { getOrCreateGroupConversation } from '@/lib/conversations';
import { useSearchParams } from 'next/navigation';
import { Button } from '../ui/button';
import Link from 'next/link';


interface ConversationListProps {
  userId: string;
  club: Club | null;
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({ userId, club, selectedConversationId, onSelectConversation }: ConversationListProps) {
  const firestore = useFirestore();
  const searchParams = useSearchParams();

  // This effect ensures a group chat exists for the selected club.
  useEffect(() => {
    if (firestore && club && !club.groupConversationId) {
        console.log(`Ensuring group chat exists for club: ${club.name}`);
        getOrCreateGroupConversation(firestore, club);
    }
  }, [firestore, club]);

  const conversationsQuery = useMemoFirebase(() => {
    if (!firestore || !club) return null;
    
    // This query fetches the group conversation for the selected club.
    return query(
        collection(firestore, 'conversations'), 
        where('type', '==', 'group'),
        where('clubId', '==', club.id)
    );
  }, [firestore, club]);

  const { data: conversations, isLoading: isLoadingConversations } = useCollection<Conversation>(conversationsQuery);
  
  // When the selected club changes or conversations load,
  // automatically select the group chat.
  useEffect(() => {
    if (club && conversations && conversations.length > 0) {
        const groupChat = conversations[0];
        if (groupChat.id !== selectedConversationId) {
             onSelectConversation(groupChat.id);
        }
    }
  }, [club, conversations, onSelectConversation, selectedConversationId]);


  if (!club) {
    return (
      <div className="h-full flex flex-col border-r">
        <CardHeader>
            <CardTitle className="font-headline text-xl">Conversations</CardTitle>
        </CardHeader>
        <div className="flex-1 flex items-center justify-center text-center p-4">
            <p className="text-muted-foreground">Select a club to see its conversations.</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col border-r">
       <CardHeader className="border-b">
            <CardTitle className="font-headline text-xl">Group Chat</CardTitle>
            <CardDescription>For {club.name}</CardDescription>
       </CardHeader>
       <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
               {isLoadingConversations && <p className="p-4 text-muted-foreground">Loading...</p>}
               {!isLoadingConversations && conversations && conversations.length > 0 ? conversations.map(convo => {
                    const isSelected = selectedConversationId === convo.id;
                    const lastMessageText = convo.lastMessage?.senderId === userId 
                        ? `You: ${convo.lastMessage.text}` 
                        : convo.lastMessage?.text;

                    return (
                        <div
                            key={convo.id}
                            onClick={() => onSelectConversation(convo.id)}
                            className={cn(
                                "flex items-center gap-4 p-3 rounded-lg cursor-pointer hover:bg-muted",
                                isSelected && "bg-muted"
                            )}
                        >
                            <Avatar className="h-10 w-10">
                                <AvatarImage src={convo.avatarUrl} />
                                <AvatarFallback>{convo.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 truncate">
                                <div className="flex justify-between items-center">
                                    <p className="font-semibold truncate text-sm">{convo.name}</p>
                                    {convo.lastMessage?.timestamp && (
                                         <p className="text-xs text-muted-foreground whitespace-nowrap">
                                            {formatDistanceToNow(convo.lastMessage.timestamp.toDate(), { addSuffix: true })}
                                        </p>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground truncate">{lastMessageText || 'No messages yet'}</p>
                            </div>
                        </div>
                    );
                }) : (
                     !isLoadingConversations && (
                        <div className="text-center text-muted-foreground p-8">
                            <p>No group chat found for this club.</p>
                        </div>
                     )
                )}
            </div>
       </ScrollArea>
    </div>
  );
}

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
import { getOrCreateGroupConversation, getOrCreatePrivateConversation } from '@/lib/conversations';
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
    if (!firestore || !userId) return null;
    
    // This query fetches all private conversations the user is in.
    return query(
        collection(firestore, 'conversations'), 
        where('participants', 'array-contains', userId),
        orderBy('lastMessage.timestamp', 'desc')
    );
  }, [firestore, userId]);

  const { data: allConversations, isLoading: isLoadingConversations } = useCollection<Conversation>(conversationsQuery);
  
  // Filter conversations client-side to match the selected club context
  const conversations = useMemo(() => {
      if (!allConversations || !club) return [];
      
      return allConversations.filter(convo => {
          // Rule 1: Include the group chat for the selected club.
          if (convo.type === 'group' && convo.clubId === club.id) {
              return true;
          }
          // Rule 2: For private convos, include it only if the *other* participant is also a member of the *selected* club.
          if (convo.type === 'private') {
              const otherParticipantId = convo.participants.find(p => p !== userId);
              // Check if the other participant and the club's members map exist
              return otherParticipantId && club.members && club.members[otherParticipantId];
          }
          return false;
      })
  }, [allConversations, club, userId]);
  
  // When the selected club changes, if there's no selected conversation,
  // automatically select the group chat for that club.
  useEffect(() => {
    if (club && conversations) {
        const groupChat = conversations.find(c => c.type === 'group' && c.clubId === club.id);
        if (groupChat && (!selectedConversationId || !conversations.some(c => c.id === selectedConversationId))) {
            onSelectConversation(groupChat.id);
        }
    }
  }, [club, conversations, onSelectConversation, selectedConversationId]);


  // Effect to handle selecting a conversation from a URL parameter
  useEffect(() => {
    const convoIdFromUrl = searchParams.get('c');
    if (convoIdFromUrl && convoIdFromUrl !== selectedConversationId) {
        onSelectConversation(convoIdFromUrl);
    }
  }, [searchParams, onSelectConversation, selectedConversationId]);

  if (!club) {
    return (
      <div className="h-full flex flex-col">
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
    <div className="h-full flex flex-col">
       <CardHeader className="border-b">
            <CardTitle className="font-headline text-xl">Conversations</CardTitle>
            <CardDescription>For {club.name}</CardDescription>
       </CardHeader>
       <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
               {isLoadingConversations && <p className="p-4 text-muted-foreground">Loading...</p>}
               {!isLoadingConversations && conversations && conversations.length > 0 ? conversations.map(convo => {
                    const isGroupChat = convo.type === 'group';
                    const otherParticipantId = convo.participants.find(p => p !== userId);

                    const convoName = isGroupChat ? "Group Chat" : (convo.participantProfiles[otherParticipantId || '']?.name || 'Unknown User');
                    const convoAvatar = isGroupChat ? club.imageUrl : (convo.participantProfiles[otherParticipantId || '']?.avatarUrl || '');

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
                                <AvatarImage src={convoAvatar} />
                                <AvatarFallback>{convoName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 truncate">
                                <div className="flex justify-between items-center">
                                    <p className="font-semibold truncate text-sm">{convoName}</p>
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
                            <p>No conversations for this club yet.</p>
                        </div>
                     )
                )}
            </div>
       </ScrollArea>
    </div>
  );
}

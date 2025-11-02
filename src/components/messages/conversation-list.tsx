'use client';

import { useEffect, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, orderBy, doc, writeBatch, serverTimestamp, getDocs } from 'firebase/firestore';
import type { Conversation, UserProfile, Club } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { CardHeader, CardTitle } from '../ui/card';
import { getOrCreateGroupConversation } from '@/lib/conversations';
import { useSearchParams } from 'next/navigation';
import { Button } from '../ui/button';
import Link from 'next/link';

interface ConversationListProps {
  userId: string;
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({ userId, selectedConversationId, onSelectConversation }: ConversationListProps) {
  const firestore = useFirestore();
  const searchParams = useSearchParams();
  const { user } = useUser();

  const conversationsQuery = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return query(
        collection(firestore, 'conversations'), 
        where('participants', 'array-contains', userId),
        orderBy('lastMessage.timestamp', 'desc')
    );
  }, [firestore, userId]);

  const { data: conversations, isLoading: isLoadingConversations } = useCollection<Conversation>(conversationsQuery);
  
  const myClubsQuery = useMemoFirebase(() => {
    if (!firestore || !userId) return null;
    return query(collection(firestore, 'clubs'), where(`members.${userId}`, 'in', ['owner', 'member']));
  }, [firestore, userId]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);

  // This effect ensures group chats exist for every club the user is a member of.
  useEffect(() => {
      if (firestore && user && myClubs && myClubs.length > 0) {
          myClubs.forEach(club => {
              if (!club.groupConversationId) {
                console.log(`Ensuring group chat exists for club: ${club.name}`);
                getOrCreateGroupConversation(firestore, club);
              }
          });
      }
  }, [firestore, user, myClubs]);

  // Effect to handle selecting a conversation from a URL parameter
  useEffect(() => {
    const convoIdFromUrl = searchParams.get('c');
    if (convoIdFromUrl && convoIdFromUrl !== selectedConversationId) {
        onSelectConversation(convoIdFromUrl);
    }
  }, [searchParams, onSelectConversation, selectedConversationId]);

  const isLoading = isLoadingClubs || isLoadingConversations;
  
  if (isLoading) {
    return <div className="p-4"><CardTitle>Loading...</CardTitle></div>;
  }
  
  return (
    <div className="h-full flex flex-col">
       <CardHeader>
            <CardTitle className="font-headline text-2xl">Messages</CardTitle>
       </CardHeader>
       <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
                {!isLoadingClubs && myClubs && myClubs.length === 0 ? (
                    <div className="text-center text-muted-foreground p-8">
                        <p className="mb-4">You haven't joined any clubs yet. Join a club to start messaging!</p>
                        <Button asChild>
                            <Link href="/clubs/find">Find a Club</Link>
                        </Button>
                    </div>
                ) : conversations && conversations.length > 0 ? conversations.map(convo => {
                    const otherParticipantId = convo.participants.find(p => p !== userId);
                    
                    const isGroupChat = convo.type === 'group';
                    const convoName = convo.name || (convo.participantProfiles[otherParticipantId || '']?.name || 'Unknown User');
                    const convoAvatar = convo.avatarUrl || (convo.participantProfiles[otherParticipantId || '']?.avatarUrl || '');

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
                            <Avatar className="h-12 w-12">
                                <AvatarImage src={convoAvatar} />
                                <AvatarFallback>{convoName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 truncate">
                                <div className="flex justify-between items-center">
                                    <p className="font-semibold truncate">{convoName}</p>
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
                     <div className="text-center text-muted-foreground p-8">
                        <p>No conversations yet.</p>
                    </div>
                )}
            </div>
       </ScrollArea>
    </div>
  );
}

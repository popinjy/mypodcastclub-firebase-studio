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
import { Input } from '../ui/input';
import { Popover, PopoverContent, PopoverTrigger, PopoverAnchor } from '../ui/popover';
import { Search, Loader2 } from 'lucide-react';


interface ConversationListProps {
  userId: string;
  club: Club | null;
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({ userId, club, selectedConversationId, onSelectConversation }: ConversationListProps) {
  const firestore = useFirestore();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearchPopoverOpen, setIsSearchPopoverOpen] = useState(false);

  // This effect ensures a group chat exists for the selected club.
  useEffect(() => {
    if (firestore && club && !club.groupConversationId) {
        console.log(`Ensuring group chat exists for club: ${club.name}`);
        getOrCreateGroupConversation(firestore, club);
    }
  }, [firestore, club]);

  const conversationsQuery = useMemoFirebase(() => {
    if (!firestore || !userId || !club) return null;
    
    // This query fetches all private conversations the user is in, plus the group chat for the selected club.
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
          if (convo.type === 'group' && convo.clubId === club.id) {
              return true;
          }
          // For private convos, we need to check if the *other* participant is a member of the selected club.
          if (convo.type === 'private') {
              const otherParticipantId = convo.participants.find(p => p !== userId);
              return otherParticipantId && club.members && club.members[otherParticipantId];
          }
          return false;
      })
  }, [allConversations, club, userId]);

  // Effect to handle selecting a conversation from a URL parameter
  useEffect(() => {
    const convoIdFromUrl = searchParams.get('c');
    if (convoIdFromUrl && convoIdFromUrl !== selectedConversationId) {
        onSelectConversation(convoIdFromUrl);
    }
  }, [searchParams, onSelectConversation, selectedConversationId]);

  useEffect(() => {
      if (searchQuery) {
          setIsSearchPopoverOpen(true);
          handleSearch();
      } else {
          setIsSearchPopoverOpen(false);
          setSearchResults([]);
      }
  }, [searchQuery]);

  const handleSearch = async () => {
    if (!searchQuery || !firestore || !club?.memberIds) return;
    setIsSearching(true);
    
    // Fetch profiles of members in the current club who are not the current user
    const otherMemberIds = club.memberIds.filter(id => id !== userId);
    if(otherMemberIds.length === 0) {
        setSearchResults([]);
        setIsSearching(false);
        return;
    }

    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('id', 'in', otherMemberIds), where('name', '>=', searchQuery), where('name', '<=', searchQuery + '\uf8ff'));
    
    const snapshot = await getDocs(q);
    const users = snapshot.docs.map(doc => doc.data() as UserProfile);
    
    setSearchResults(users);
    setIsSearching(false);
  };
  
  const handleSelectUser = async (otherUser: UserProfile) => {
    if (!firestore || !userId) return;
    setIsSearchPopoverOpen(false);
    setSearchQuery('');
    setSearchResults([]);

    const newConvoId = await getOrCreatePrivateConversation(firestore, userId, otherUser.id);
    if (newConvoId) {
        onSelectConversation(newConvoId);
    }
  };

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
        <div className="p-4 border-b">
             <Popover open={isSearchPopoverOpen} onOpenChange={setIsSearchPopoverOpen}>
                <PopoverAnchor asChild>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Start a new chat..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                </PopoverAnchor>
                <PopoverContent className="p-1 w-[calc(var(--radix-popover-trigger-width)-2px)]" onOpenAutoFocus={(e) => e.preventDefault()}>
                   <ScrollArea className="h-48">
                        {isSearching && (
                            <div className="flex items-center justify-center p-4">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            </div>
                        )}
                        {!isSearching && searchResults.length > 0 && (
                            <div className="space-y-1">
                                {searchResults.map(user => (
                                    <div key={user.id} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectUser(user)}>
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={user.avatarUrl} />
                                            <AvatarFallback>{user.name?.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <p className="text-sm font-medium">{user.name}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                        {!isSearching && searchResults.length === 0 && searchQuery && (
                            <p className="text-center text-sm text-muted-foreground p-4">No members found.</p>
                        )}
                   </ScrollArea>
                </PopoverContent>
            </Popover>
        </div>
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

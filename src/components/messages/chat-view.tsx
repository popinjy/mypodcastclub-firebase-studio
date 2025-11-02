'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, doc } from 'firebase/firestore';
import type { Message, Conversation, UserProfile, Club } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Loader2, MessageSquarePlus } from 'lucide-react';
import { CardHeader, CardTitle, CardDescription } from '../ui/card';
import { getOrCreatePrivateConversation } from '@/lib/conversations';
import { useRouter } from 'next/navigation';

interface ChatViewProps {
  conversationId: string;
  currentUserId: string;
}

function OtherUserAvatar({ userId }: { userId: string }) {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return doc(firestore, 'users', userId);
    }, [firestore, userId]);
    
    const { data: userProfile, isLoading } = useDoc<UserProfile>(userRef);

    if (isLoading || !userProfile) {
        return <div className="h-6 w-6 bg-muted rounded-full" />;
    }

    return (
        <Avatar className="h-6 w-6">
            <AvatarImage src={userProfile.avatarUrl} />
            <AvatarFallback>{userProfile.name?.charAt(0)}</AvatarFallback>
        </Avatar>
    )
}

export function ChatView({ conversationId, currentUserId }: ChatViewProps) {
  const firestore = useFirestore();
  const router = useRouter();
  const [newMessage, setNewMessage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !conversationId) return null;
    return query(
      collection(firestore, 'conversations', conversationId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, conversationId]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);
  
  const conversationRef = useMemoFirebase(() => {
      if (!firestore || !conversationId) return null;
      return doc(firestore, 'conversations', conversationId);
  }, [firestore, conversationId]);
  
  const { data: conversation, isLoading: isLoadingConversation } = useDoc<Conversation>(conversationRef);

  const clubRef = useMemoFirebase(() => {
      if (!firestore || !conversation?.clubId) return null;
      return doc(firestore, 'clubs', conversation.clubId);
  }, [firestore, conversation]);

  const { data: club } = useDoc<Club>(clubRef);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollAreaRef.current) {
        setTimeout(() => {
             if (scrollAreaRef.current) {
                const innerDiv = scrollAreaRef.current.querySelector('div');
                if (innerDiv) {
                    innerDiv.scrollTop = innerDiv.scrollHeight;
                }
            }
        }, 100);
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !firestore || !conversationId || !currentUserId || !conversationRef) return;

    const messagesCollection = collection(firestore, 'conversations', conversationId, 'messages');
    
    const messagePayload: Omit<Message, 'id'> = {
      conversationId,
      senderId: currentUserId,
      text: newMessage,
      timestamp: serverTimestamp(),
    };

    addDocumentNonBlocking(messagesCollection, messagePayload);

    updateDocumentNonBlocking(conversationRef, {
        lastMessage: {
            text: newMessage,
            senderId: currentUserId,
            timestamp: serverTimestamp()
        }
    });

    setNewMessage('');
  };
  
  const handleMessageOwner = async () => {
    if (!firestore || !currentUserId || !club || !club.ownerId) return;

    const privateConvoId = await getOrCreatePrivateConversation(firestore, currentUserId, club.ownerId);

    if (privateConvoId) {
        // A bit of a hack to force a redirect. In a real app, you might lift state up
        // to the parent page to handle the conversation switch without a full reload.
        router.push(`/messages?c=${privateConvoId}`);
    }
  };

  const isLoading = isLoadingConversation || isLoadingMessages;

  if (isLoading) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  if (!conversation) {
      return (
          <div className="h-full flex items-center justify-center">
              <p>Conversation not found.</p>
          </div>
      )
  }

  const otherParticipantId = conversation.participants.find(p => p !== currentUserId);
  const isGroupChat = conversation.type === 'group';
  const chatName = isGroupChat ? conversation.name : (conversation.participantProfiles[otherParticipantId || '']?.name || 'Conversation');


  return (
    <div className="h-full flex flex-col">
       <CardHeader className="border-b flex-row items-center justify-between">
           <div>
               <CardTitle>{chatName}</CardTitle>
               {isGroupChat && <CardDescription>Group chat for all club members</CardDescription>}
           </div>
           {isGroupChat && club && club.ownerId !== currentUserId && (
               <Button variant="outline" onClick={handleMessageOwner}>
                   <MessageSquarePlus className="mr-2" />
                   Message Owner
               </Button>
           )}
       </CardHeader>
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages?.map(msg => {
            const isCurrentUser = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex items-end gap-2 w-full",
                  isCurrentUser ? "justify-end" : "justify-start"
                )}
              >
               {!isCurrentUser && isGroupChat && <OtherUserAvatar userId={msg.senderId} />}
                <div
                  className={cn(
                    "max-w-xs lg:max-w-md p-3 rounded-lg",
                    isCurrentUser
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            autoComplete="off"
          />
          <Button type="submit" size="icon" disabled={!newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}


'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, doc } from 'firebase/firestore';
import type { Message, Conversation, UserProfile } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Loader2 } from 'lucide-react';
import { CardHeader, CardTitle, CardDescription } from '../ui/card';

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
        return <div className="h-6 w-6 bg-muted rounded-full animate-pulse" />;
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
  const [newMessage, setNewMessage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const conversationRef = useMemoFirebase(() => {
      if (!firestore || !conversationId) return null;
      return doc(firestore, 'conversations', conversationId);
  }, [firestore, conversationId]);
  
  const { data: conversation, isLoading: isLoadingConversation } = useDoc<Conversation>(conversationRef);

  const messagesQuery = useMemoFirebase(() => {
    // Only query for messages if the conversation has been loaded
    if (!firestore || !conversationId || isLoadingConversation) return null;
    return query(
      collection(firestore, 'conversations', conversationId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, conversationId, isLoadingConversation]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);
  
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

  if (isLoadingConversation) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  if (!conversation) {
      return (
          <div className="h-full flex items-center justify-center">
              <p>Conversation not found.</p>
          </div>
      )
  }

  const chatName = conversation.name || 'Group Chat';
  const chatDescription = `A place for all members of ${conversation.name} to chat.`;

  return (
    <div className="h-full flex flex-col">
       <CardHeader className="border-b flex-row items-center justify-between">
           <div>
               <CardTitle>{chatName}</CardTitle>
               <CardDescription>{chatDescription}</CardDescription>
           </div>
       </CardHeader>
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {isLoadingMessages ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {messages && messages.map(msg => {
              const isCurrentUser = msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-end gap-2 w-full",
                    isCurrentUser ? "justify-end" : "justify-start"
                  )}
                >
                {!isCurrentUser && <OtherUserAvatar userId={msg.senderId} />}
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
        )}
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

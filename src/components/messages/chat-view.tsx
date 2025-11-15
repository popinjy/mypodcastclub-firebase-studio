'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, doc } from 'firebase/firestore';
import type { Message, Conversation, UserProfile, Club } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Loader2 } from 'lucide-react';
import { CardHeader, CardTitle, CardDescription } from '../ui/card';
import { getOrCreateGroupConversation } from '@/lib/conversations';

interface ChatViewProps {
  club: Club;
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

export function ChatView({ club, currentUserId }: ChatViewProps) {
  const firestore = useFirestore();
  const [newMessage, setNewMessage] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(club.groupConversationId || null);
  const [isSending, setIsSending] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // When the club prop changes, update the internal conversationId state
  useEffect(() => {
    setConversationId(club.groupConversationId || null);
  }, [club]);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !conversationId) return null;
    return query(
      collection(firestore, 'conversations', conversationId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, conversationId]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);
  
  useEffect(() => {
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
    if (!newMessage.trim() || !firestore || !currentUserId) return;
    
    setIsSending(true);

    let currentConvoId = conversationId;

    // If there's no conversationId, create one first.
    if (!currentConvoId) {
        const newConvoId = await getOrCreateGroupConversation(firestore, club);
        if (newConvoId) {
            currentConvoId = newConvoId;
            setConversationId(newConvoId); // Update state for subsequent messages
        } else {
            console.error("Failed to create or retrieve conversation.");
            setIsSending(false);
            return;
        }
    }

    const conversationRef = doc(firestore, 'conversations', currentConvoId);
    const messagesCollection = collection(conversationRef, 'messages');
    
    const messagePayload: Omit<Message, 'id'> = {
      conversationId: currentConvoId,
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
    setIsSending(false);
  };

  const chatName = club.name || 'Group Chat';
  const chatDescription = `A place for all members of ${club.name} to chat.`;

  const renderMessageContent = () => {
    if (isLoadingMessages) {
        return (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        );
    }

    if (!conversationId) {
        return (
            <div className="flex justify-center items-center h-full text-center p-8">
                <p className="text-muted-foreground">Be the first to send a message in {club.name}!</p>
            </div>
        )
    }

    return (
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
            {!isCurrentUser && msg.senderId !== 'system' && <OtherUserAvatar userId={msg.senderId} />}
                <div
                className={cn(
                    "max-w-xs lg:max-w-md p-3 rounded-lg",
                    isCurrentUser
                    ? "bg-primary text-primary-foreground"
                    : msg.senderId === 'system'
                    ? "bg-transparent text-muted-foreground text-xs text-center w-full"
                    : "bg-muted"
                )}
                >
                <p className={cn("text-sm", msg.senderId === 'system' && 'italic')}>{msg.text}</p>
                </div>
            </div>
            );
        })}
        </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
       <CardHeader className="border-b flex-row items-center justify-between">
           <div>
               <CardTitle>{chatName}</CardTitle>
               <CardDescription>{chatDescription}</CardDescription>
           </div>
       </CardHeader>
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {renderMessageContent()}
      </ScrollArea>
      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            autoComplete="off"
          />
          <Button type="submit" size="icon" disabled={!newMessage.trim() || isSending}>
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

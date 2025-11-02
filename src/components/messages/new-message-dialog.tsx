'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, where, getDocs, serverTimestamp, doc, writeBatch } from 'firebase/firestore';
import type { Club, Conversation, UserProfile, Message } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface NewMessageDialogProps {
    club: Club;
    recipient: 'owner' | 'all';
    triggerButtonText: string;
}

export function NewMessageDialog({ club, recipient, triggerButtonText }: NewMessageDialogProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !firestore) {
            toast({ variant: 'destructive', title: "You must be logged in to send a message." });
            router.push('/login');
            return;
        }
        if (!message.trim()) {
            toast({ variant: 'destructive', title: "Message cannot be empty." });
            return;
        }

        setIsSending(true);

        try {
            if (recipient === 'owner') {
                await sendPrivateMessage();
            } else {
                await sendGroupAnnouncement();
            }
            toast({ title: "Message Sent!", description: `Your message has been sent to ${recipient === 'owner' ? 'the club owner' : 'all members'}.`});
            setMessage('');
            setOpen(false);
        } catch (error: any) {
            console.error("Failed to send message:", error);
            toast({ variant: 'destructive', title: "Error", description: "Failed to send message. Please try again." });
        } finally {
            setIsSending(false);
        }
    };

    const sendPrivateMessage = async () => {
        if (!user || !firestore || !club.ownerId) return;

        const ownerRef = doc(firestore, 'users', club.ownerId);
        const ownerSnap = await getDocs(query(collection(firestore, 'users'), where('id', '==', club.ownerId)));
        const ownerProfileData = ownerSnap.docs[0]?.data() as UserProfile | undefined;
        
        const currentUserProfileRef = doc(firestore, 'users', user.uid);
        const currentUserProfileSnap = await getDocs(query(collection(firestore, 'users'), where('id', '==', user.uid)));
        const currentUserProfileData = currentUserProfileSnap.docs[0]?.data() as UserProfile | undefined;

        // Look for an existing conversation
        const conversationsRef = collection(firestore, "conversations");
        const existingConvoQuery = query(
            conversationsRef,
            where('type', '==', 'private'),
            where('participants', 'array-contains', user.uid)
        );
        const querySnapshot = await getDocs(existingConvoQuery);
        let existingConvo = null;
        querySnapshot.forEach(docSnap => {
            const convo = docSnap.data() as Conversation;
            if (convo.participants.includes(club.ownerId)) {
                existingConvo = { id: docSnap.id, ...convo };
            }
        });

        let convoId;
        if (existingConvo) {
            convoId = existingConvo.id;
        } else {
            // Create a new conversation
            const newConvoRef = doc(collection(firestore, 'conversations'));
            const newConversation: Omit<Conversation, 'id'> = {
                participants: [user.uid, club.ownerId],
                participantProfiles: {
                    [user.uid]: { name: currentUserProfileData?.name, avatarUrl: currentUserProfileData?.avatarUrl },
                    [club.ownerId]: { name: ownerProfileData?.name, avatarUrl: ownerProfileData?.avatarUrl },
                },
                type: 'private',
            };
            await addDocumentNonBlocking(collection(firestore, 'conversations'), newConversation);
            convoId = newConvoRef.id;
        }

        // Add the message to the conversation
        const messagePayload: Omit<Message, 'id'> = {
            conversationId: convoId,
            senderId: user.uid,
            text: message,
            timestamp: serverTimestamp(),
        };
        await addDocumentNonBlocking(collection(firestore, 'conversations', convoId, 'messages'), messagePayload);

        // Update the last message on the conversation
        await updateDocumentNonBlocking(doc(firestore, 'conversations', convoId), {
            lastMessage: { text: message, senderId: user.uid, timestamp: serverTimestamp() }
        });
    };

    const sendGroupAnnouncement = async () => {
        if (!user || !firestore) return;

        // Look for an existing group conversation for this club
        const conversationsRef = collection(firestore, "conversations");
        const groupConvoQuery = query(
            conversationsRef,
            where('type', '==', 'group'),
            where('name', '==', club.name) // Assuming club name is unique for group chats
        );

        const querySnapshot = await getDocs(groupConvoQuery);
        let convoId;

        if (!querySnapshot.empty) {
            convoId = querySnapshot.docs[0].id;
        } else {
            // Create a new group conversation
            const newConvoRef = doc(collection(firestore, 'conversations'));
            const participants = club.members ? Object.keys(club.members) : [];
            const newConversation: Omit<Conversation, 'id'> = {
                participants: participants,
                participantProfiles: {}, // Can be populated if needed
                type: 'group',
                name: club.name,
                avatarUrl: club.imageUrl,
            };
            await addDocumentNonBlocking(collection(firestore, 'conversations'), newConversation);
            convoId = newConvoRef.id;
        }

        // Add the message
        const messagePayload: Omit<Message, 'id'> = {
            conversationId: convoId,
            senderId: user.uid,
            text: message,
            timestamp: serverTimestamp(),
        };
        await addDocumentNonBlocking(collection(firestore, 'conversations', convoId, 'messages'), messagePayload);

        // Update the last message on the conversation
        await updateDocumentNonBlocking(doc(firestore, 'conversations', convoId), {
            lastMessage: { text: message, senderId: user.uid, timestamp: serverTimestamp() }
        });
    };

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen && !user) {
            toast({ title: "Please Log In", description: "You must be logged in to send a message." });
            router.push('/login');
            return;
        }
        setOpen(isOpen);
        if (!isOpen) {
            setMessage('');
            setIsSending(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button variant={recipient === 'all' ? 'default' : 'outline'} className="w-full justify-center">
                    {triggerButtonText}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Message {recipient === 'owner' ? 'Club Owner' : 'All Members'}</DialogTitle>
                    <DialogDescription>
                       Your message will be sent as {recipient === 'owner' ? 'a private message.' : 'an announcement to the entire club.'}
                    </DialogDescription>
                </DialogHeader>
                <form id="new-message-form" onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid w-full gap-1.5">
                        <Label htmlFor="message">Message</Label>
                        <Textarea
                            placeholder="Type your message here."
                            id="message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                        />
                    </div>
                </form>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" form="new-message-form" disabled={isSending}>
                        {isSending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Send Message
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

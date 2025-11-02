'use client';
import {
  Firestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import type { Club, Conversation, UserProfile } from '@/lib/types';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';

/**
 * Finds or creates a private 1-on-1 conversation between two users.
 * @param firestore - The Firestore instance.
 * @param currentUserId - The ID of the currently logged-in user.
 * @param otherUserId - The ID of the other user.
 * @returns The ID of the existing or new conversation.
 */
export async function getOrCreatePrivateConversation(
  firestore: Firestore,
  currentUserId: string,
  otherUserId: string
): Promise<string | null> {
  if (currentUserId === otherUserId) {
    console.error("Cannot create a conversation with oneself.");
    return null;
  }

  const conversationsRef = collection(firestore, 'conversations');
  // Check for an existing private conversation
  const q = query(
    conversationsRef,
    where('type', '==', 'private'),
    where('participants', 'array-contains', currentUserId)
  );

  const querySnapshot = await getDocs(q);
  const existingConvo = querySnapshot.docs.find(d => {
    const data = d.data() as Conversation;
    return data.participants.includes(otherUserId) && data.participants.length === 2;
  });

  if (existingConvo) {
    return existingConvo.id;
  }

  // --- Create a new conversation if none exists ---
  const batch = writeBatch(firestore);

  // 1. Fetch user profiles
  const currentUserRef = doc(firestore, 'users', currentUserId);
  const otherUserRef = doc(firestore, 'users', otherUserId);
  // This is a simplified fetch; in a real app, you might use a dedicated hook or function
  const currentUserSnap = await getDocs(query(collection(firestore, 'users'), where('id', '==', currentUserId)));
  const otherUserSnap = await getDocs(query(collection(firestore, 'users'), where('id', '==', otherUserId)));
  
  const currentUserProfile = currentUserSnap.docs[0]?.data() as UserProfile | undefined;
  const otherUserProfile = otherUserSnap.docs[0]?.data() as UserProfile | undefined;

  // 2. Create the new conversation document
  const newConversationRef = doc(collection(firestore, 'conversations'));
  const newConversation: Omit<Conversation, 'id'> = {
    participants: [currentUserId, otherUserId],
    type: 'private',
    participantProfiles: {
        [currentUserId]: {
            name: currentUserProfile?.name || 'User',
            avatarUrl: currentUserProfile?.avatarUrl || ''
        },
        [otherUserId]: {
            name: otherUserProfile?.name || 'User',
            avatarUrl: otherUserProfile?.avatarUrl || ''
        }
    },
    lastMessage: {
      text: 'Conversation started.',
      senderId: currentUserId,
      timestamp: serverTimestamp(),
    },
  };
  batch.set(newConversationRef, newConversation);

  try {
    await batch.commit();
    return newConversationRef.id;
  } catch (error) {
    console.error("Error creating private conversation:", error);
    return null;
  }
}

/**
 * Ensures a group conversation exists for a club and returns its ID.
 * If it doesn't exist, it creates one.
 * @param firestore - The Firestore instance.
 * @param club - The club object.
 * @returns The ID of the group conversation.
 */
export async function getOrCreateGroupConversation(
  firestore: Firestore,
  club: Club
): Promise<string | null> {
    if (club.groupConversationId) {
        return club.groupConversationId;
    }

    const conversationsRef = collection(firestore, 'conversations');
    const newConversationRef = doc(conversationsRef);
    
    const participantIds = Object.keys(club.members || {});
    if (participantIds.length === 0) return null; // Cannot create chat for empty club

    // In a real app, you would fetch all profiles. For now, we'll leave it sparse.
    const participantProfiles: Conversation['participantProfiles'] = {};

    const newConversationData: Omit<Conversation, 'id'> = {
        name: club.name,
        avatarUrl: club.imageUrl,
        type: 'group',
        clubId: club.id,
        participants: participantIds,
        participantProfiles,
        lastMessage: {
            text: 'Club chat created!',
            senderId: 'system', // or club owner ID
            timestamp: serverTimestamp(),
        }
    };
    
    const clubRef = doc(firestore, 'clubs', club.id);

    // Use a batch to create the conversation and update the club atomically
    const batch = writeBatch(firestore);
    batch.set(newConversationRef, newConversationData);
    batch.update(clubRef, { groupConversationId: newConversationRef.id });

    try {
        await batch.commit();
        console.log(`Group conversation created for club ${club.name} with ID ${newConversationRef.id}`);
        return newConversationRef.id;
    } catch (error) {
        console.error("Error creating group conversation:", error);
        return null;
    }
}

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
import type { Club, Conversation } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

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

    const conversationsCollection = collection(firestore, 'conversations');
    // Check if a group conversation document already exists for this clubId
    const q = query(conversationsCollection, where('clubId', '==', club.id), where('type', '==', 'group'));
    
    try {
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const existingConvo = querySnapshot.docs[0];
            // If it exists but isn't linked on the club object, update the club object
            if (club.id) {
                const clubRef = doc(firestore, 'clubs', club.id);
                const batch = writeBatch(firestore);
                batch.update(clubRef, { groupConversationId: existingConvo.id });
                await batch.commit();
            }
            return existingConvo.id;
        }
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: `conversations`, // Path for a query
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        // We re-throw the original error to ensure the UI knows something went wrong.
        throw serverError;
    }


    const newConversationRef = doc(conversationsCollection);
    
    const participantIds = Object.keys(club.members || {});
    if (participantIds.length === 0) {
        // Can't create a chat for a club with no members (owner is a member)
        console.warn(`Attempted to create group chat for club "${club.name}" with no members.`);
        return null;
    }

    const newConversationData: Omit<Conversation, 'id'> = {
        name: club.name,
        avatarUrl: club.imageUrl,
        type: 'group',
        clubId: club.id,
        participants: participantIds,
        participantProfiles: {}, // In a real app, you might pre-populate this
        lastMessage: {
            text: 'Club chat created!',
            senderId: 'system',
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
        // This will now create and emit a contextual error for the batch write
        const permissionError = new FirestorePermissionError({
          // While a batch can have multiple paths, we'll report the primary one
          path: newConversationRef.path,
          operation: 'write',
          requestResourceData: newConversationData,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw error;
    }
}

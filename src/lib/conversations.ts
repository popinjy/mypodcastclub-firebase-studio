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
import type { Club } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Gets the ID of a group conversation for a club, creating it if it doesn't exist.
 * This function is designed to be called from the client-side.
 * It includes detailed error handling for Firestore security rule violations.
 * @param firestore - The Firestore instance.
 * @param club - The club object for which to find or create a conversation.
 * @returns The ID of the group conversation, or null if an error occurs.
 */
export async function getOrCreateGroupConversation(
  firestore: Firestore,
  club: Club
): Promise<string | null> {
  // If the club object already has a conversation ID, return it immediately.
  if (club.groupConversationId) {
    return club.groupConversationId;
  }

  const conversationsCollection = collection(firestore, 'conversations');
  const q = query(
    conversationsCollection,
    where('clubId', '==', club.id),
    where('type', '==', 'group')
  );

  try {
    const querySnapshot = await getDocs(q);

    // If a conversation already exists, update the club and return the ID.
    if (!querySnapshot.empty) {
      const existingConvoId = querySnapshot.docs[0].id;
      const clubRef = doc(firestore, 'clubs', club.id);
      // Use a batch to be safe, though a simple update would also work.
      const batch = writeBatch(firestore);
      batch.update(clubRef, { groupConversationId: existingConvoId });
      await batch.commit();
      return existingConvoId;
    }
  } catch (serverError) {
    const permissionError = new FirestorePermissionError({
        path: `conversations`, // Path for a query
        operation: 'list',
    });
    errorEmitter.emit('permission-error', permissionError);
    console.error('Permission error while querying for conversations:', serverError);
    return null; // Stop execution if we can't query.
  }

  // If we reach here, no conversation exists, so we create one.
  const newConversationRef = doc(conversationsCollection);
  const clubRef = doc(firestore, 'clubs', club.id);

  // Ensure participants are correctly identified from the members map.
  const participantIds = Object.keys(club.members || {});
  if (participantIds.length === 0) {
    console.warn(`Attempted to create group chat for club "${club.name}" with no members.`);
    return null;
  }

  const newConversationData = {
    name: club.name,
    avatarUrl: club.imageUrl,
    type: 'group',
    clubId: club.id,
    participants: participantIds,
    participantProfiles: {}, // This can be populated by a cloud function or on first message.
    lastMessage: {
      text: 'Club chat created!',
      senderId: 'system',
      timestamp: serverTimestamp(),
    },
  };

  try {
    // Use a batch to create the conversation and update the club atomically.
    const batch = writeBatch(firestore);
    batch.set(newConversationRef, newConversationData);
    batch.update(clubRef, { groupConversationId: newConversationRef.id });

    await batch.commit();

    return newConversationRef.id;
  } catch (serverError) {
     const permissionError = new FirestorePermissionError({
        path: `conversations/${newConversationRef.id}`, // Path for the new document
        operation: 'create',
        requestResourceData: newConversationData,
    });
    errorEmitter.emit('permission-error', permissionError);
    console.error('Permission error while creating conversation:', serverError);
    return null;
  }
}

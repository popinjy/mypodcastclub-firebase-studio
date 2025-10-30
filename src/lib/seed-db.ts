
'use client';

import { collection, writeBatch, doc, getDocs, serverTimestamp, getDocsFromServer, query } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { mockClubs, mockEvents, mockSuggestions, mockRequests, mockUsers } from '@/lib/mock-data';

// WARNING: This will delete all existing data in the specified collections
// and replace it with mock data.
export async function seedDatabase(db: Firestore, userId: string) {
  if (!userId) {
    return { success: false, message: "User must be logged in to seed database." };
  }
  
  console.log("Starting database seed...");

  // Collections to clear
  const collectionsToClear = ['clubs', 'events', 'suggestions', 'requests'];

  try {
    // Clear existing data
    for (const col of collectionsToClear) {
      const colRef = collection(db, col);
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        const deleteBatch = writeBatch(db);
        snapshot.forEach(doc => {
          deleteBatch.delete(doc.ref);
        });
        await deleteBatch.commit();
        console.log(`Cleared collection: ${col}`);
      }
    }

    // Create a new write batch for seeding
    const batch = writeBatch(db);

    const clubRefs: { name: string, ref: any }[] = [];

    // Seed Clubs
    mockClubs.forEach((clubData, index) => {
      const clubOwnerId = index === 0 || index === 2 ? userId : `user-${index + 1}`;
      
      const members: Record<string, 'owner' | 'member'> = { [clubOwnerId]: 'owner' };
      // Add current user as member to all clubs for easy testing
      if (clubOwnerId !== userId) {
        members[userId] = 'member';
      }

      const newClub: Omit<Club, 'id'> = {
          ...clubData,
          ownerId: clubOwnerId,
          members,
          memberCount: Object.keys(members).length,
      };
      const clubRef = doc(collection(db, 'clubs'));
      batch.set(clubRef, newClub);
      clubRefs.push({ name: newClub.name, ref: clubRef });
    });
    console.log("Seeding clubs...");

    await batch.commit(); // Commit clubs first to get their IDs

    // We need to get the documents back from the server to get their generated IDs
    const clubsSnapshot = await getDocsFromServer(query(collection(db, 'clubs')));
    const createdClubs: Club[] = [];
    clubsSnapshot.forEach(doc => createdClubs.push({ id: doc.id, ...doc.data() } as Club));

    const seedBatch2 = writeBatch(db);

    // Seed Events
    mockEvents.forEach(eventData => {
        const club = createdClubs.find(c => c.name === eventData.clubName);
        if (club) {
            const eventRef = doc(collection(db, 'events'));
            const eventWithClubId = { ...eventData, clubId: club.id, date: serverTimestamp() };
             // @ts-ignore
            if(eventData.date) eventWithClubId.date = eventData.date;
            seedBatch2.set(eventRef, eventWithClubId);
        }
    });
    console.log("Seeding events...");

    // Seed Suggestions
    mockSuggestions.forEach(suggestionData => {
        const club = createdClubs.find(c => c.name === "The Daily Dose"); // Assign to one club for simplicity
        if (club) {
            const suggestionRef = doc(collection(db, 'suggestions'));
            seedBatch2.set(suggestionRef, { ...suggestionData, clubId: club.id });
        }
    });
    console.log("Seeding suggestions...");
    
    // Seed Requests
    mockRequests.forEach(requestData => {
        const club = createdClubs.find(c => c.name === "Crime Junkies Anonymous"); // Assign to one club for simplicity
        if (club) {
            const requestRef = doc(collection(db, 'requests'));
            const fullRequest = {
                ...requestData,
                clubId: club.id,
                clubName: club.name,
                userId: mockUsers['user-4'].id,
                userName: mockUsers['user-4'].name,
                userAvatar: mockUsers['user-4'].avatarUrl,
                date: serverTimestamp()
            };
            seedBatch2.set(requestRef, fullRequest);
        }
    });
    console.log("Seeding requests...");

    await seedBatch2.commit();

    console.log("Database seeding complete!");
    return { success: true, message: "Database seeded successfully." };
  } catch (error: any) {
    console.error("Error seeding database:", error);
    return { success: false, message: `Error seeding database: ${error.message}` };
  }
}

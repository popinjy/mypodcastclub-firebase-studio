
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Club, PodcastSuggestion, ClubEvent, MembershipRequest, User } from '@/lib/types';
import { mockClubs, mockCurrentUser } from '@/lib/mock-data';

interface ClubsContextType {
  clubs: Club[];
  addClub: (club: Club) => void;
  getClubById: (id: string) => Club | undefined;
  updateSuggestionStatus: (suggestionId: string, status: 'approved' | 'rejected') => void;
  updateSuggestionVotes: (suggestionId: string, voteType: 'up' | 'down') => void;
  updateClub: (updatedClub: Club) => void;
  deleteClub: (clubId: string) => void;
  addEvent: (event: ClubEvent) => void;
  getEventById: (eventId: string) => ClubEvent | undefined;
  updateEvent: (updatedEvent: ClubEvent) => void;
  deleteEvent: (eventId: string) => void;
  addMembershipRequest: (club: Club) => void;
  updateMembershipRequest: (requestId: string, status: 'approved' | 'rejected') => void;
  removeMember: (clubId: string, userId: string) => void;
}

const ClubsContext = createContext<ClubsContextType | undefined>(undefined);

export function ClubsProvider({ children }: { children: ReactNode }) {
  const [clubs, setClubs] = useState<Club[]>(mockClubs);

  const addClub = (club: Club) => {
    setClubs(prevClubs => [...prevClubs, { ...club, isMember: true, memberCount: 1 }]);
  };

  const getClubById = (id: string): Club | undefined => {
    return clubs.find(c => c.id === id);
  };
  
  const updateSuggestionStatus = (suggestionId: string, status: 'approved' | 'rejected') => {
    setClubs(prevClubs =>
      prevClubs.map(club => ({
        ...club,
        suggestions: club.suggestions.map(suggestion =>
          suggestion.id === suggestionId ? { ...suggestion, status } : suggestion
        ),
      }))
    );
  };

  const updateSuggestionVotes = (suggestionId: string, voteType: 'up' | 'down') => {
    setClubs(prevClubs =>
      prevClubs.map(club => ({
        ...club,
        suggestions: club.suggestions.map(suggestion => {
          if (suggestion.id === suggestionId) {
            const newVotes = suggestion.votes + (voteType === 'up' ? 1 : -1);
            return { ...suggestion, votes: newVotes };
          }
          return suggestion;
        }),
      }))
    );
  };

  const updateClub = (updatedClub: Club) => {
    setClubs(prevClubs =>
      prevClubs.map(club => (club.id === updatedClub.id ? updatedClub : club))
    );
  };

  const deleteClub = (clubId: string) => {
    setClubs(prevClubs => prevClubs.filter(club => club.id !== clubId));
  };
  
  const addEvent = (event: ClubEvent) => {
      setClubs(prevClubs => prevClubs.map(club => {
          if (club.id === event.clubId) {
              return { ...club, events: [...club.events, event] };
          }
          return club;
      }));
  };
  
  const getEventById = (eventId: string): ClubEvent | undefined => {
      for (const club of clubs) {
          const event = club.events.find(e => e.id === eventId);
          if (event) return event;
      }
      return undefined;
  };

  const updateEvent = (updatedEvent: ClubEvent) => {
      setClubs(prevClubs => prevClubs.map(club => {
          if (club.id === updatedEvent.clubId) {
              return {
                  ...club,
                  events: club.events.map(event => event.id === updatedEvent.id ? updatedEvent : event)
              };
          }
          return club;
      }));
  };
  
  const deleteEvent = (eventId: string) => {
      setClubs(prevClubs => prevClubs.map(club => ({
          ...club,
          events: club.events.filter(event => event.id !== eventId)
      })));
  };

  const addMembershipRequest = (club: Club) => {
    const newRequest: MembershipRequest = {
        id: `req-${Date.now()}`,
        user: mockCurrentUser,
        club: { id: club.id, name: club.name },
        date: new Date(),
        status: 'pending',
    };

    setClubs(prevClubs => prevClubs.map(c => {
        if (c.id === club.id) {
            return { ...c, requests: [...c.requests, newRequest] };
        }
        return c;
    }));
  };

  const updateMembershipRequest = (requestId: string, status: 'approved' | 'rejected') => {
      setClubs(prevClubs => prevClubs.map(club => {
          const request = club.requests.find(r => r.id === requestId);
          if (request && status === 'approved') {
              return {
                  ...club,
                  memberCount: club.memberCount + 1,
                  requests: club.requests.map(r => r.id === requestId ? { ...r, status } : r),
              }
          }
          
          return {
              ...club,
              requests: club.requests.map(request =>
                  request.id === requestId ? { ...request, status } : request
              )
          }
      }));
  };

  const removeMember = (clubId: string, userId: string) => {
    // In a real app, this would be a more complex operation involving user checks.
    // For now, we'll just decrement the member count and set isMember to false.
    setClubs(prevClubs => prevClubs.map(club => {
      if (club.id === clubId) {
        return {
          ...club,
          memberCount: club.memberCount - 1,
          isMember: false, // For the current user
        };
      }
      return club;
    }));
  };

  const value = {
    clubs,
    addClub,
    getClubById,
    updateSuggestionStatus,
    updateSuggestionVotes,
    updateClub,
    deleteClub,
    addEvent,
    getEventById,
    updateEvent,
    deleteEvent,
    addMembershipRequest,
    updateMembershipRequest,
    removeMember,
  };

  return <ClubsContext.Provider value={value}>{children}</ClubsContext.Provider>;
}

export function useClubs() {
  const context = useContext(ClubsContext);
  if (context === undefined) {
    throw new Error('useClubs must be used within a ClubsProvider');
  }
  return context;
}

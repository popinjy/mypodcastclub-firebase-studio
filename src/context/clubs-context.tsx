
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Club, PodcastSuggestion, ClubEvent } from '@/lib/types';
import { mockClubs } from '@/lib/mock-data';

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
}

const ClubsContext = createContext<ClubsContextType | undefined>(undefined);

export function ClubsProvider({ children }: { children: ReactNode }) {
  const [clubs, setClubs] = useState<Club[]>(mockClubs);

  const addClub = (club: Club) => {
    setClubs(prevClubs => [...prevClubs, club]);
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

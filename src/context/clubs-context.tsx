'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Club } from '@/lib/types';
import { mockClubs } from '@/lib/mock-data';

interface ClubsContextType {
  clubs: Club[];
  addClub: (club: Club) => void;
  getClubById: (id: string) => Club | undefined;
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

  const value = {
    clubs,
    addClub,
    getClubById,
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

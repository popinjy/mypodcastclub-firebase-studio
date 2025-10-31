
'use client';

import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { ArrowLeft, CalendarOff } from 'lucide-react';
import { useMemo } from 'react';
import { Club } from '@/lib/types';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export default function ClubEventsPage() {
  const params = useParams();
  const clubId = params.clubId as string;
  const firestore = useFirestore();

  const clubRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);
  const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

  if (isLoadingClub) {
    return (
        <SidebarProvider defaultOpen>
            <AppSidebar />
            <SidebarInset className="bg-background">
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8"><div>Loading...</div></main>
            </SidebarInset>
        </SidebarProvider>
    )
  }

  if (!club) {
    notFound();
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href={`/clubs/${club.id}`}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Club</span>
              </Link>
            </Button>
            <div>
                <h1 className="text-3xl font-headline font-bold text-foreground">
                    Club Meetings
                </h1>
                 <p className="text-muted-foreground">For {club.name}</p>
            </div>
          </div>

          <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <CalendarOff className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="text-xl font-semibold mt-4">Events Temporarily Unavailable</p>
              <p className="text-muted-foreground mt-2">The events feature is currently being updated. Please check back later.</p>
          </div>

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

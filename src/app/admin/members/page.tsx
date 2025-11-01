
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { MemberListItem } from '@/components/admin/member-list-item';

export default function MembersPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading } = useCollection<Club>(ownedClubsQuery);

  const defaultAccordionValue = useMemo(() => {
    if (ownedClubs && ownedClubs.length > 0) {
      return ownedClubs.map(club => club.id);
    }
    return [];
  }, [ownedClubs]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Admin</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Manage Members
            </h1>
          </div>

          {isLoading && <p>Loading clubs...</p>}

          {!isLoading && ownedClubs && ownedClubs.length > 0 ? (
            <Accordion type="multiple" defaultValue={defaultAccordionValue} className="w-full">
              {ownedClubs.map(club => (
                <AccordionItem key={club.id} value={club.id}>
                  <AccordionTrigger className="text-xl font-semibold hover:no-underline">
                    {club.name} ({club.memberCount || 0} members)
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 pt-2">
                        {club.members && Object.keys(club.members).map(memberId => (
                            <MemberListItem key={memberId} userId={memberId} club={club} />
                        ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            !isLoading && (
              <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="text-xl font-semibold mt-4">No Clubs Found</p>
                <p className="text-muted-foreground mt-2">You do not own any clubs to manage members for.</p>
              </div>
            )
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}


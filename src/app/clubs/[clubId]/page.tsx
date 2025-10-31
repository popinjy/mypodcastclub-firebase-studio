
'use client';

import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Users, MapPin, Globe, Lock, Calendar, Lightbulb } from "lucide-react";
import type { Club, PodcastSuggestion } from '@/lib/types';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, query, collection, where } from 'firebase/firestore';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';

export default function ClubDetailsPage() {
    const params = useParams();
    const clubId = Array.isArray(params.clubId) ? params.clubId[0] : params.clubId;
    const firestore = useFirestore();

    const clubRef = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return doc(firestore, 'clubs', clubId);
    }, [firestore, clubId]);

    const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

    // This is the correct loading state check.
    // We are loading if the clubId or firestore aren't ready, OR if useDoc is still loading.
    const isLoading = !clubId || !firestore || isLoadingClub || !club;

    if (isLoading) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8 flex items-center justify-center">
                        <p>Loading club details...</p>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }

    // This check now only runs AFTER loading is complete.
    if (!club) {
        notFound();
    }
    
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="max-w-4xl mx-auto space-y-8">
                        <div>
                            <Button asChild variant="outline" size="sm" className="mb-4">
                                <Link href="/">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to All Clubs
                                </Link>
                            </Button>
                            <Card className="overflow-hidden">
                                <div className="relative h-56 w-full">
                                    <Image src={club.imageUrl} alt={club.name} fill className="object-cover" data-ai-hint={club.imageHint} />
                                </div>
                                <CardHeader className="pt-6">
                                    <CardTitle className="text-4xl font-headline">{club.name}</CardTitle>
                                    <CardDescription className="text-md">{club.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                    <div className="flex items-center gap-2 text-muted-foreground"><Users className="w-4 h-4 text-primary" /> <span>{club.memberCount || 0} Members</span></div>
                                    <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4 text-primary" /> <span>{club.location}</span></div>
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        {club.visibility === 'public' ? <Globe className="w-4 h-4 text-primary" /> : <Lock className="w-4 h-4 text-primary" />}
                                        <span className="capitalize">{club.visibility} Club</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="w-4 h-4 text-primary" /> <span>No upcoming events</span></div>
                                </CardContent>
                                <CardFooter className="flex flex-col sm:flex-row gap-2">
                                    <Button>Request to Join</Button>
                                    <SuggestPodcastDialog clubId={club.id} />
                                </CardFooter>
                            </Card>
                        </div>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

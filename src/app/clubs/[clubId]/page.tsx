
'use client';

import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Users, MapPin, Globe, Lock, Calendar, Lightbulb, MessageSquareQuote } from "lucide-react";
import type { Club, PodcastSuggestion } from '@/lib/types';
import { useFirestore, useDoc, useMemoFirebase, useCollection, useUser } from '@/firebase';
import { doc, query, collection, where } from 'firebase/firestore';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';
import { ApprovedSuggestionCard } from '@/components/clubs/approved-suggestion-card';

export default function ClubDetailsPage() {
    const params = useParams();
    const clubId = Array.isArray(params.clubId) ? params.clubId[0] : params.clubId;
    const firestore = useFirestore();
    const { user } = useUser();

    const clubRef = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return doc(firestore, 'clubs', clubId);
    }, [firestore, clubId]);

    const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

    const approvedSuggestionsQuery = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return query(
            collection(firestore, 'suggestions'), 
            where('clubId', '==', clubId),
            where('status', '==', 'approved')
        );
    }, [firestore, clubId]);

    const { data: approvedSuggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(approvedSuggestionsQuery);

    const isMember = user && club?.members?.[user.uid];

    const isLoading = !clubId || !firestore || isLoadingClub;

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
                        
                        {isMember && (
                            <div>
                                <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Approved Suggestions</h2>
                                {isLoadingSuggestions && <p>Loading suggestions...</p>}
                                {!isLoadingSuggestions && approvedSuggestions && approvedSuggestions.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {approvedSuggestions.map(suggestion => (
                                            <ApprovedSuggestionCard key={suggestion.id} suggestion={suggestion} />
                                        ))}
                                    </div>
                                ) : (
                                    <Card className="text-center py-12">
                                        <CardContent className="space-y-2">
                                             <MessageSquareQuote className="mx-auto h-10 w-10 text-muted-foreground" />
                                            <p className="font-semibold">No Approved Suggestions</p>
                                            <p className="text-sm text-muted-foreground">There are no approved podcast suggestions for this club yet.</p>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

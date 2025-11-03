
'use client';

import { useEffect, useState } from 'react';
import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getPodcastEpisodeDetails } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode } from '@/lib/types';
import { Loader2, ArrowLeft } from 'lucide-react';

export default function PodcastDetailsPage() {
    const params = useParams();
    const trackId = parseInt(params.trackId as string, 10);
    const [episode, setEpisode] = useState<PodcastEpisode | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!trackId) {
            setError("Invalid episode ID.");
            setIsLoading(false);
            return;
        }

        const fetchDetails = async () => {
            setIsLoading(true);
            try {
                const details = await getPodcastEpisodeDetails(trackId);
                if (details) {
                    setEpisode(details);
                } else {
                    setError("Episode not found.");
                }
            } catch (err) {
                console.error(err);
                setError("Failed to fetch episode details.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchDetails();
    }, [trackId]);

    if (isLoading) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-8 flex justify-center items-center">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }
    
    if (error) {
        notFound();
    }
    
    if (!episode) {
        return null;
    }


    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="max-w-4xl mx-auto">
                        <Button asChild variant="outline" className="mb-4">
                            <Link href="/community">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Community
                            </Link>
                        </Button>
                        <Card>
                            <CardContent className="p-6">
                                <div className="flex flex-col md:flex-row gap-6">
                                    <div className="md:w-1/3">
                                        <Image
                                            src={episode.artworkUrl}
                                            alt={episode.podcastName}
                                            width={300}
                                            height={300}
                                            className="rounded-lg w-full aspect-square object-cover"
                                        />
                                    </div>
                                    <div className="md:w-2/3">
                                        <h1 className="text-2xl font-bold font-headline">{episode.episodeTitle}</h1>
                                        <p className="text-lg text-muted-foreground">{episode.podcastName}</p>
                                        
                                        {/* This is where the description will go */}
                                        <div
                                            className="mt-4 text-sm text-foreground/80 prose prose-sm max-w-none"
                                            dangerouslySetInnerHTML={{ __html: episode.description || '' }}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

'use client';

import { useEffect, useState } from 'react';
import { useParams, notFound, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getPodcastEpisodeDetails } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode } from '@/lib/types';
import { Loader2, ArrowLeft, Clock, Calendar, ExternalLink, Hash, Podcast as PodcastIcon } from 'lucide-react';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';

function formatDuration(milliseconds?: number): string | null {
    if (!milliseconds) return null;
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) {
        return `${hours} hr ${minutes} min`;
    }
    return `${minutes} min`;
}

export default function PodcastDetailsPage() {
    const params = useParams();
    const searchParams = useSearchParams();

    const trackId = parseInt(params.trackId as string, 10);
    const collectionId = searchParams.get('collectionId');
    const episodeTitle = searchParams.get('title');

    const [episode, setEpisode] = useState<PodcastEpisode | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isNaN(trackId)) {
            setIsLoading(false);
            setError("Invalid track ID");
            return;
        }

        const fetchDetails = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const details = await getPodcastEpisodeDetails({
                    trackId,
                    collectionId: collectionId ? parseInt(collectionId, 10) : undefined,
                    episodeTitle: episodeTitle || undefined,
                });

                if (details) {
                    setEpisode(details);
                } else {
                    setError("Episode not found.");
                }
            } catch (err: any) {
                console.error(err);
                setError("Failed to fetch episode details.");
                setEpisode(null);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDetails();
    }, [trackId, collectionId, episodeTitle]);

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
    
    if (error || !episode) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8 text-center">
                        <div className="py-16">
                            <PodcastIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h1 className="text-2xl font-bold mt-4">Episode Not Found</h1>
                            <p className="text-muted-foreground mt-2">{error || "The podcast episode you are looking for could not be found."}</p>
                            <Button asChild className="mt-6">
                                <Link href="/community">Return to Community</Link>
                            </Button>
                        </div>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }
    
    const duration = formatDuration(episode.duration);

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
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="md:col-span-1 space-y-4">
                                        {episode.artworkUrl && (
                                            <Image
                                                src={episode.artworkUrl}
                                                alt={episode.podcastName || 'Podcast artwork'}
                                                width={300}
                                                height={300}
                                                className="rounded-lg w-full aspect-square object-cover shadow-lg"
                                            />
                                        )}
                                        <div className="space-y-2 text-sm">
                                            {episode.releaseDate && (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Calendar className="h-4 w-4" />
                                                    <span>{format(new Date(episode.releaseDate), 'MMMM d, yyyy')}</span>
                                                </div>
                                            )}
                                             {duration && (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Clock className="h-4 w-4" />
                                                    <span>{duration}</span>
                                                </div>
                                            )}
                                             {episode.trackId && (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Hash className="h-4 w-4" />
                                                    <span>Track ID: {episode.trackId}</span>
                                                </div>
                                            )}
                                        </div>

                                        {episode.episodeUrl && (
                                            <Button asChild className="w-full">
                                                <a href={episode.episodeUrl} target="_blank" rel="noopener noreferrer">
                                                    Listen Now <ExternalLink className="ml-2 h-4 w-4" />
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <h1 className="text-2xl font-bold font-headline">{episode.episodeTitle}</h1>
                                        {episode.podcastName && <p className="text-lg text-muted-foreground">{episode.podcastName}</p>}
                                        
                                        {episode.description && (
                                            <div
                                                className="mt-4 text-sm text-foreground/80 prose prose-sm max-w-none prose-p:my-2"
                                            >
                                               <ReactMarkdown>{episode.description}</ReactMarkdown>
                                            </div>
                                        )}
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

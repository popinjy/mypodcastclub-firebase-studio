
'use client';

import { useState } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPodcastEpisodeDetails } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode } from '@/lib/types';
import { Loader2, ArrowLeft, Clock, Calendar, ExternalLink, Search } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/hooks/use-toast';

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

export default function PodcastDetailsToolPage() {
    const [trackId, setTrackId] = useState('');
    const [episode, setEpisode] = useState<PodcastEpisode | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleFetchDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        const id = parseInt(trackId, 10);
        if (isNaN(id)) {
            toast({ variant: 'destructive', title: 'Invalid Track ID', description: 'Please enter a valid number.' });
            return;
        }

        setIsLoading(true);
        setEpisode(null);
        try {
            const details = await getPodcastEpisodeDetails(id);
            if (details) {
                setEpisode(details);
            } else {
                toast({ variant: 'destructive', title: 'Not Found', description: `No episode found for Track ID ${id}.` });
            }
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'API Error', description: 'Failed to fetch episode details.' });
            setEpisode(null);
        } finally {
            setIsLoading(false);
        }
    };

    const duration = formatDuration(episode?.duration);

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="max-w-4xl mx-auto space-y-8">
                        <div>
                            <h1 className="text-3xl font-headline font-bold text-foreground">Podcast Details Lookup</h1>
                            <p className="text-muted-foreground mt-2">Enter an iTunes Track ID to fetch episode details.</p>
                        </div>
                        
                        <Card>
                            <CardHeader>
                                <CardTitle>Search by Track ID</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleFetchDetails} className="flex items-end gap-2">
                                    <div className="grid gap-1.5 flex-1">
                                        <Label htmlFor="trackId">iTunes Track ID</Label>
                                        <Input
                                            id="trackId"
                                            type="text"
                                            value={trackId}
                                            onChange={(e) => setTrackId(e.target.value)}
                                            placeholder="e.g., 1000604709440"
                                        />
                                    </div>
                                    <Button type="submit" disabled={isLoading || !trackId}>
                                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                        Fetch Details
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                        
                        {isLoading && (
                             <div className="flex justify-center items-center h-64">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            </div>
                        )}

                        {episode && (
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
                                            <h2 className="text-2xl font-bold font-headline">{episode.episodeTitle}</h2>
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
                        )}
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

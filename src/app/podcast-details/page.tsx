
'use client';

import { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { searchPodcastShows, getEpisodesForShow } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode, PodcastShow } from '@/lib/types';
import { Loader2, ArrowLeft, Clock, Calendar, ExternalLink, Search, ListMusic, ShieldCheck, ShieldAlert, Hash, Folder } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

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

const SearchCard = ({ searchQuery, setSearchQuery, handleSearch, isLoading }: { searchQuery: string, setSearchQuery: (q: string) => void, handleSearch: (e: React.FormEvent) => void, isLoading: boolean }) => (
    <Card>
        <CardHeader>
            <CardTitle>Search for a Podcast Show</CardTitle>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSearch} className="flex items-end gap-2">
                <div className="grid gap-1.5 flex-1">
                    <Label htmlFor="show-search">Show Name</Label>
                    <Input
                        id="show-search"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="e.g., The Daily, Waveform..."
                    />
                </div>
                <Button type="submit" disabled={isLoading || !searchQuery}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                    Search
                </Button>
            </form>
        </CardContent>
    </Card>
);
SearchCard.displayName = 'SearchCard';

function PodcastDetailsToolPageContent() {
    const searchParams = useSearchParams();
    const [searchQuery, setSearchQuery] = useState('');
    const [episodeSearchInput, setEpisodeSearchInput] = useState('');
    const [activeEpisodeFilter, setActiveEpisodeFilter] = useState('');

    const [shows, setShows] = useState<PodcastShow[]>([]);
    const [selectedShow, setSelectedShow] = useState<PodcastShow | null>(null);
    const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    
    const performSearch = async (query: string) => {
        if (!query) return;

        setIsLoading(true);
        setSelectedShow(null);
        setSelectedEpisode(null);
        setShows([]);
        setEpisodes([]);
        try {
            const results = await searchPodcastShows({ query });
            if (results.length > 0) {
                setShows(results);
            } else {
                toast({ variant: 'destructive', title: 'Not Found', description: `No shows found for "${query}".` });
            }
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'API Error', description: 'Failed to fetch show details.' });
        } finally {
            setIsLoading(false);
        }
    }

    // Effect to run search if query param exists on load
    useEffect(() => {
        const initialSearch = searchParams.get('search');
        const initialEpisodeTitle = searchParams.get('episode_title');
        
        if (initialSearch) {
            setSearchQuery(initialSearch);
            performSearch(initialSearch);
        }
        if (initialEpisodeTitle) {
            setEpisodeSearchInput(initialEpisodeTitle);
            setActiveEpisodeFilter(initialEpisodeTitle);
        }
    }, [searchParams]);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        setEpisodeSearchInput(''); 
        setActiveEpisodeFilter('');
        performSearch(searchQuery);
    };

    const handleEpisodeSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveEpisodeFilter(episodeSearchInput);
    }


    const handleSelectShow = async (show: PodcastShow) => {
        setIsLoading(true);
        setSelectedShow(show);
        setSelectedEpisode(null);
        setShows([]);
        try {
            const episodeResults = await getEpisodesForShow(show.collectionId);
            setEpisodes(episodeResults);
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'API Error', description: 'Failed to fetch episodes for this show.' });
        } finally {
            setIsLoading(false);
        }
    };

    const resetSearch = () => {
        setSearchQuery('');
        setShows([]);
        setSelectedShow(null);
        setEpisodes([]);
        setSelectedEpisode(null);
        setIsLoading(false);
        setEpisodeSearchInput('');
        setActiveEpisodeFilter('');
    }
    
    const duration = formatDuration(selectedEpisode?.duration);

    const filteredEpisodes = useMemo(() => {
        if (!activeEpisodeFilter) {
            return episodes;
        }
        return episodes.filter(ep => ep.episodeTitle.toLowerCase().includes(activeEpisodeFilter.toLowerCase()));
    }, [episodes, activeEpisodeFilter]);

    const EpisodeDetailsCard = () => (
        <Card>
            <CardHeader>
                <Button variant="outline" size="sm" onClick={() => setSelectedEpisode(null)}>
                    <ArrowLeft className="mr-2" />
                    Back to Episode List
                </Button>
            </CardHeader>
            <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1 space-y-4">
                        {selectedEpisode?.artworkUrl && (
                            <Image
                                src={selectedEpisode.artworkUrl}
                                alt={selectedEpisode.podcastName || 'Podcast artwork'}
                                width={300}
                                height={300}
                                className="rounded-lg w-full aspect-square object-cover shadow-lg"
                            />
                        )}
                        <div className="space-y-2 text-sm">
                            {selectedEpisode?.releaseDate && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>{format(new Date(selectedEpisode.releaseDate), 'MMMM d, yyyy')}</span>
                                </div>
                            )}
                             {duration && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Clock className="h-4 w-4" />
                                    <span>{duration}</span>
                                </div>
                            )}
                             {selectedEpisode?.contentAdvisoryRating && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    {selectedEpisode.contentAdvisoryRating === 'Clean' ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                                    <span>{selectedEpisode.contentAdvisoryRating}</span>
                                </div>
                            )}
                             {selectedShow?.collectionId && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Folder className="h-4 w-4" />
                                    <span>Show ID: {selectedShow.collectionId}</span>
                                </div>
                            )}
                            {selectedEpisode?.trackId && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Hash className="h-4 w-4" />
                                    <span>Episode ID: {selectedEpisode.trackId}</span>
                                </div>
                            )}
                        </div>

                        {selectedEpisode?.episodeUrl && (
                            <Button asChild className="w-full">
                                <a href={selectedEpisode.episodeUrl} target="_blank" rel="noopener noreferrer">
                                    Listen Now <ExternalLink className="ml-2 h-4 w-4" />
                                </a>
                            </Button>
                        )}
                    </div>
                    <div className="md:col-span-2">
                        <h2 className="text-2xl font-bold font-headline">{selectedEpisode?.episodeTitle}</h2>
                        {selectedEpisode?.podcastName && <p className="text-lg text-muted-foreground">{selectedEpisode.podcastName}</p>}
                        
                        {selectedEpisode?.description && (
                            <div className="mt-4 text-sm text-foreground/80 prose prose-sm max-w-none prose-p:my-2">
                               <ReactMarkdown>{selectedEpisode.description}</ReactMarkdown>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    const EpisodeListCard = () => (
        <Card>
            <CardHeader>
                 <Button variant="outline" size="sm" onClick={resetSearch}>
                    <ArrowLeft className="mr-2" />
                    Back to Show Search
                </Button>
                 <div className="flex items-center gap-4 pt-4">
                    {selectedShow?.artworkUrl && (
                        <Image src={selectedShow.artworkUrl} alt={selectedShow.collectionName} width={60} height={60} className="rounded-lg" />
                    )}
                    <div>
                        <CardTitle className="font-headline">{selectedShow?.collectionName}</CardTitle>
                        <CardDescription>{selectedShow?.artistName}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleEpisodeSearch} className="space-y-2">
                    <Label htmlFor="episode-search">Search episodes</Label>
                    <div className="flex gap-2">
                        <Input 
                            id="episode-search"
                            placeholder="Filter episodes by title..."
                            value={episodeSearchInput}
                            onChange={(e) => setEpisodeSearchInput(e.target.value)}
                        />
                         <Button type="submit" size="icon">
                            <Search className="h-4 w-4" />
                        </Button>
                    </div>
                </form>
                <ScrollArea className="h-80 mt-4 border rounded-md">
                    <div className="p-2 space-y-1">
                    {filteredEpisodes.map(episode => (
                        <div key={episode.trackId} onClick={() => setSelectedEpisode(episode)} className="p-2 rounded-md hover:bg-muted cursor-pointer flex items-center gap-3">
                           <Image src={episode.artworkUrl || selectedShow?.artworkUrl || ''} alt="" width={32} height={32} className="rounded-md bg-muted" />
                           <div>
                            <p className="font-medium text-sm line-clamp-1">{episode.episodeTitle}</p>
                            {episode.releaseDate && <p className="text-xs text-muted-foreground">{format(new Date(episode.releaseDate), 'MMM d, yyyy')}</p>}
                           </div>
                        </div>
                    ))}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
    
    const ShowListCard = () => (
        <Card>
            <CardHeader>
                <CardTitle>Select a Show</CardTitle>
            </CardHeader>
            <CardContent>
                 <ScrollArea className="h-96 border rounded-md">
                    <div className="p-2 space-y-1">
                    {shows.map(show => (
                        <div key={show.collectionId} onClick={() => handleSelectShow(show)} className="p-2 rounded-md hover:bg-muted cursor-pointer flex items-center gap-3">
                           {show.artworkUrl && <Image src={show.artworkUrl} alt={show.collectionName} width={40} height={40} className="rounded-md" />}
                           <div>
                            <p className="font-medium text-sm line-clamp-1">{show.collectionName}</p>
                            <p className="text-xs text-muted-foreground">{show.artistName}</p>
                           </div>
                        </div>
                    ))}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );

    const renderMainContent = () => {
        if (selectedEpisode) return <EpisodeDetailsCard />;
        if (selectedShow) return <EpisodeListCard />;
        if (isLoading) {
            return (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            );
        }
        if (shows.length > 0) return <ShowListCard />;
        return null;
    }

    return (
        <main className="p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <div className="bg-secondary p-3 rounded-lg text-secondary-foreground"><ListMusic className="h-6 w-6" /></div>
                        <h1 className="text-3xl font-headline font-bold text-foreground">Podcast Details Lookup</h1>
                    </div>
                    <p className="text-muted-foreground">Find a podcast show, then select an episode to view its details.</p>
                </div>
                
                <SearchCard 
                    searchQuery={searchQuery} 
                    setSearchQuery={setSearchQuery} 
                    handleSearch={handleSearch} 
                    isLoading={isLoading && shows.length === 0} 
                />

                {renderMainContent()}
                
            </div>
        </main>
    );
}

export default function PodcastDetailsToolPage() {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <Suspense fallback={
                    <main className="p-8 flex justify-center items-center">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </main>
                }>
                    <PodcastDetailsToolPageContent />
                </Suspense>
            </SidebarInset>
        </SidebarProvider>
    );
}

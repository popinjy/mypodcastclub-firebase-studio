
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { generateDiscussionQuestions, GenerateDiscussionQuestionsInput } from '@/ai/flows/generate-discussion-questions-flow';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { Loader2, Search, Lightbulb, ListChecks } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function AiSandboxPage() {
    const { toast } = useToast();

    // State for finding an episode
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    
    // State for generating questions
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [discussionQuestions, setDiscussionQuestions] = useState<string[]>([]);


    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery) return;
        setIsSearching(true);
        setDiscussionQuestions([]);
        setSelectedEpisode(null);
        try {
            const results = await searchPodcastEpisodes({ query: searchQuery });
            setSearchResults(results);
        } catch (error) {
            console.error('Failed to search for podcasts:', error);
            toast({
                variant: 'destructive',
                title: 'Search Failed',
                description: 'Could not fetch podcast search results.',
            });
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectEpisode = (episode: PodcastEpisode) => {
        setSelectedEpisode(episode);
        setSearchResults([]);
        setSearchQuery(`${episode.podcastName} - ${episode.episodeTitle}`);
    };

    const handleGenerateQuestions = async () => {
        if (!selectedEpisode) return;
        setIsGenerating(true);
        setDiscussionQuestions([]);
        try {
            const input: GenerateDiscussionQuestionsInput = {
                podcastName: selectedEpisode.podcastName,
                episodeTitle: selectedEpisode.episodeTitle,
            };
            const result = await generateDiscussionQuestions(input);
            setDiscussionQuestions(result.questions);
        } catch (error) {
            console.error('Failed to generate questions:', error);
            toast({
                variant: 'destructive',
                title: 'Generation Failed',
                description: 'Could not generate discussion questions.',
            });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8 flex justify-center">
                    <div className="w-full max-w-3xl space-y-8">
                        <div className="text-center">
                            <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-4">
                                <Lightbulb className="w-10 h-10" />
                            </div>
                            <h1 className="font-headline text-4xl font-bold">AI Sandbox</h1>
                            <p className="text-muted-foreground text-lg mt-2">Your AI-powered podcast club assistant.</p>
                        </div>

                         <Card>
                            <CardHeader>
                                <CardTitle>Generate Discussion Questions</CardTitle>
                                <CardDescription>Find a podcast episode and let the AI create thoughtful discussion questions for your next club meeting.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <form onSubmit={handleSearch} className="space-y-2">
                                    <label htmlFor="podcast-search" className="font-medium">1. Find a Podcast Episode</label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="podcast-search"
                                            placeholder="Search by podcast or episode title..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                        />
                                        <Button type="submit" disabled={isSearching || !searchQuery}>
                                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                            <span className="sr-only">Search</span>
                                        </Button>
                                    </div>
                                </form>

                                {searchResults.length > 0 && (
                                    <ScrollArea className="h-48 border rounded-md">
                                        <div className="p-2 space-y-1">
                                            {searchResults.map((episode) => (
                                                <div
                                                    key={episode.episodeTitle + episode.podcastName}
                                                    className="flex items-center gap-4 p-2 rounded-md hover:bg-muted cursor-pointer"
                                                    onClick={() => handleSelectEpisode(episode)}
                                                >
                                                    <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded-md bg-muted" />
                                                    <div>
                                                        <p className="font-semibold text-sm line-clamp-1">{episode.episodeTitle}</p>
                                                        <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </ScrollArea>
                                )}

                                {selectedEpisode && (
                                     <div className="space-y-2">
                                         <label className="font-medium">2. Generate Questions</label>
                                        <div className="p-3 rounded-md bg-muted/50 border flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={50} height={50} className="rounded-lg" />
                                                <div>
                                                    <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                                                    <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                                                </div>
                                            </div>
                                            <Button onClick={handleGenerateQuestions} disabled={isGenerating}>
                                                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ListChecks className="mr-2 h-4 w-4" />}
                                                Generate
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                            {discussionQuestions.length > 0 && (
                                <CardFooter className="flex flex-col items-start gap-4">
                                    <h3 className="text-lg font-semibold">Generated Questions:</h3>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/90">
                                        {discussionQuestions.map((q, index) => <li key={index}>{q}</li>)}
                                    </ul>
                                </CardFooter>
                            )}
                        </Card>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

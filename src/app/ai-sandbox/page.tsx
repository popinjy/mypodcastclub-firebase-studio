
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
import { suggestPodcastsForTopic } from '@/ai/flows/suggest-podcasts-for-topic-flow';
import type { PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { Loader2, Search, Lightbulb, ListChecks, Mail, Send, RotateCcw, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUser, useAuth } from '@/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function GenerateQuestionsCard() {
    const { toast } = useToast();
    const { user } = useUser();
    const router = useRouter();

    // State for finding an episode
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    
    // State for generating questions
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [discussionQuestions, setDiscussionQuestions] = useState<string[]>([]);

    // State for sending email
    const [recipientEmail, setRecipientEmail] = useState('');
    const [isSending, setIsSending] = useState(false);

    const resetPage = () => {
        setSearchQuery('');
        setIsSearching(false);
        setSearchResults([]);
        setSelectedEpisode(null);
        setIsGenerating(false);
        setDiscussionQuestions([]);
        setRecipientEmail('');
        setIsSending(false);
        toast({ title: 'Section Reset', description: 'You can now start a new search.' });
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery) return;
        setIsSearching(true);
        setDiscussionQuestions([]);
        setSelectedEpisode(null);
        setRecipientEmail('');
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
        setRecipientEmail('');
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

    const handleSendEmail = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            toast({
                title: "Please Log In",
                description: "Redirecting to login page...",
            });
            router.push('/login');
            return;
        }

        if (!recipientEmail) {
            toast({ variant: 'destructive', title: 'Email required', description: 'Please enter a recipient email.'});
            return;
        }
        if (!selectedEpisode || discussionQuestions.length === 0) {
            toast({ variant: 'destructive', title: 'Content missing', description: 'No questions to send.'});
            return;
        }

        setIsSending(true);
        // Simulate sending email
        await new Promise(resolve => setTimeout(resolve, 1500));

        console.log('Sending email to:', recipientEmail, {
            episode: selectedEpisode,
            questions: discussionQuestions,
        });

        toast({
            title: 'Email Sent!',
            description: `Discussion questions for "${selectedEpisode.episodeTitle}" have been sent to ${recipientEmail}.`,
        });

        setIsSending(false);
    };
    
    const showResetButton = searchQuery || selectedEpisode || discussionQuestions.length > 0;

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    <div className="bg-secondary text-secondary-foreground rounded-lg p-3 w-fit">
                        <ListChecks className="w-6 h-6" />
                    </div>
                    <div>
                        <CardTitle>Generate Discussion Questions</CardTitle>
                        <CardDescription>Find a podcast episode and let the AI create thoughtful discussion questions.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={handleSearch} className="space-y-2">
                    <label htmlFor="podcast-search" className="font-medium text-sm">1. Find a Podcast Episode</label>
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
                                    key={episode.trackId}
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
                         <label className="font-medium text-sm">2. Generate Questions</label>
                        <div className="p-3 rounded-md bg-muted/50 border flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={50} height={50} className="rounded-lg" />
                                <div>
                                    <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                                    <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                                </div>
                            </div>
                            <Button onClick={handleGenerateQuestions} disabled={isGenerating}>
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <ListChecks className="mr-2 h-4 w-4" />
                                        Generate
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                )}
                {discussionQuestions.length > 0 && (
                    <div className="w-full space-y-4">
                        <h3 className="text-md font-semibold">Generated Questions:</h3>
                        <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/90 w-full">
                            {discussionQuestions.map((q, index) => <li key={index}>{q}</li>)}
                        </ul>
                        <form onSubmit={handleSendEmail} className="w-full space-y-4 pt-4 mt-4 border-t">
                            <Label htmlFor="recipient-email" className="font-medium text-sm">3. Send Questions via Email</Label>
                            <div className="flex gap-2">
                                <div className="relative flex-grow">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    <Input
                                        id="recipient-email"
                                        type="email"
                                        placeholder="friend@example.com"
                                        className="pl-10"
                                        value={recipientEmail}
                                        onChange={(e) => setRecipientEmail(e.target.value)}
                                        required
                                    />
                                </div>
                                <Button type="submit" disabled={isSending}>
                                    {isSending ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="mr-2 h-4 w-4" />
                                            Send
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </CardContent>
            
            {showResetButton && (
                <CardFooter className="flex flex-col items-start gap-4">
                    <div className="w-full pt-4 border-t flex justify-end">
                         <Button variant="outline" onClick={resetPage}>
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Start Over
                        </Button>
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}


function RecommendPodcastsCard() {
    const { toast } = useToast();
    const [topic, setTopic] = useState('');
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [suggestions, setSuggestions] = useState<any[]>([]);

    const handleSuggest = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic) return;
        setIsSuggesting(true);
        setSuggestions([]);
        try {
            const results = await suggestPodcastsForTopic({ topic });
            setSuggestions(results);
        } catch (error) {
            console.error('Failed to suggest podcasts:', error);
            toast({
                variant: 'destructive',
                title: 'Suggestion Failed',
                description: 'Could not get podcast recommendations.',
            });
        } finally {
            setIsSuggesting(false);
        }
    };
    
    const reset = () => {
        setTopic('');
        setSuggestions([]);
        setIsSuggesting(false);
    };

    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center gap-4">
                    <div className="bg-secondary text-secondary-foreground rounded-lg p-3 w-fit">
                        <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                        <CardTitle>Get Podcast Recommendations</CardTitle>
                        <CardDescription>Enter a topic and let the AI suggest relevant podcast episodes for you.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={handleSuggest} className="space-y-2">
                    <Label htmlFor="topic-input" className="font-medium text-sm">Enter a Topic</Label>
                    <div className="flex gap-2">
                        <Input
                            id="topic-input"
                            placeholder="e.g., 'The future of artificial intelligence'"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                        />
                        <Button type="submit" disabled={isSuggesting || !topic}>
                            {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                            <span className="sr-only">Suggest</span>
                        </Button>
                    </div>
                </form>

                {suggestions.length > 0 && (
                    <div className="space-y-2 pt-4">
                        <h3 className="text-md font-semibold">AI Recommendations:</h3>
                         <ScrollArea className="h-60">
                            <div className="p-1 grid grid-cols-1 gap-2">
                                {suggestions.map((episode, index) => (
                                    <div
                                        key={index}
                                        className="flex flex-col items-start gap-3 p-3 rounded-md border bg-muted/50"
                                    >
                                        <div className="flex items-center gap-3 w-full">
                                            <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded-md bg-muted" />
                                            <div className="flex-1">
                                                <p className="font-semibold text-sm line-clamp-1">{episode.episodeTitle}</p>
                                                <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                            </div>
                                        </div>
                                         <Button asChild size="sm" variant="outline" className="w-full">
                                            <Link href={`/podcast-details?search=${encodeURIComponent(episode.podcastName)}&episode_title=${encodeURIComponent(episode.episodeTitle)}`}>
                                                <Search className="mr-2 h-4 w-4" />
                                                Find this episode
                                            </Link>
                                        </Button>
                                        <p className="text-xs text-muted-foreground px-1">
                                            Clicking this will search for the show "{episode.podcastName}" on the Podcast Details page.
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </div>
                )}
            </CardContent>
             {(topic || suggestions.length > 0) && (
                <CardFooter className="flex justify-end pt-4 border-t">
                    <Button variant="outline" onClick={reset}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Start Over
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
}

export default function AiSandboxPage() {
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
                        <Tabs defaultValue="generate-questions" className="w-full">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="generate-questions">Generate Questions</TabsTrigger>
                                <TabsTrigger value="recommend-podcasts">Recommend Podcasts</TabsTrigger>
                            </TabsList>
                            <TabsContent value="generate-questions" className="mt-6">
                               <GenerateQuestionsCard />
                            </TabsContent>
                            <TabsContent value="recommend-podcasts" className="mt-6">
                               <RecommendPodcastsCard />
                            </TabsContent>
                        </Tabs>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

    
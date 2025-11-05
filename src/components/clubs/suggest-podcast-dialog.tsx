

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Lightbulb, Loader2, Search, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode, PodcastSuggestion } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '../ui/scroll-area';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';

export function SuggestPodcastDialog({ clubId }: { clubId: string}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [reason, setReason] = useState('');

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsLoading(true);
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
      setIsLoading(false);
    }
  };

  const handleSelectEpisode = (episode: PodcastEpisode) => {
    setSelectedEpisode(episode);
    setSearchResults([]);
    setSearchQuery('');
  };
  
  const handleClearSelection = () => {
      setSelectedEpisode(null);
      setReason('');
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedEpisode) {
        toast({
            variant: 'destructive',
            title: 'No Episode Selected',
            description: 'Please search for and select an episode to suggest.',
        });
        return;
    }
    if (!user || !firestore) {
      toast({ variant: "destructive", title: "Not logged in", description: "You must be logged in to make a suggestion."});
      router.push('/login');
      return;
    }

    const suggestionsCollection = collection(firestore, 'suggestions');
    const newSuggestion: Omit<PodcastSuggestion, 'id'> = {
        clubId: clubId,
        trackId: selectedEpisode.trackId,
        collectionId: selectedEpisode.collectionId,
        podcastName: selectedEpisode.podcastName,
        episodeTitle: selectedEpisode.episodeTitle,
        artworkUrl: selectedEpisode.artworkUrl,
        reason: reason,
        suggestedBy: {
            id: user.uid,
            name: user.displayName || 'Anonymous',
            avatarUrl: user.photoURL || '',
        },
        status: 'pending',
        votes: 0,
        timestamp: serverTimestamp(),
    };
    addDocumentNonBlocking(suggestionsCollection, newSuggestion);

    toast({
      title: "Suggestion Submitted!",
      description: `Thanks for suggesting "${selectedEpisode.episodeTitle}". The club admin will review it.`,
    });
    setOpen(false);
    setSelectedEpisode(null);
    setReason('');
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && !user) {
        toast({
            title: "Please Log In",
            description: "Redirecting to login page...",
        });
        router.push('/login');
        return;
    }

    setOpen(isOpen);
    if (!isOpen) {
      // Reset state on close
      setSearchQuery('');
      setSearchResults([]);
      setSelectedEpisode(null);
      setIsLoading(false);
      setReason('');
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Lightbulb className="mr-2 h-4 w-4" />
          Suggest Podcast
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">Suggest a Podcast</DialogTitle>
          <DialogDescription>
            Search for a podcast episode to share with the club.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="pr-6 -mr-6">
            <form onSubmit={handleSubmit} id="suggest-podcast-form" className="py-4 space-y-4">
              {!selectedEpisode && (
                <div className="space-y-2">
                    <Label htmlFor="podcast-search">1. Search for an Episode</Label>
                    <div className="flex gap-2">
                        <Input
                          id="podcast-search"
                          placeholder="e.g., The Daily, SmartLess..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                        />
                        <Button type="button" onClick={handleSearch} disabled={isLoading || !searchQuery}>
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Search className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                </div>
              )}

              {searchResults.length > 0 && (
                  <ScrollArea className="h-48 border rounded-md">
                      <div className="p-2 space-y-2">
                          {searchResults.map((episode) => (
                              <div
                                  key={episode.trackId}
                                  className="flex items-center gap-4 p-2 rounded-md hover:bg-muted cursor-pointer"
                                  onClick={() => handleSelectEpisode(episode)}
                              >
                                  <Image
                                      src={episode.artworkUrl}
                                      alt={episode.podcastName}
                                      width={40}
                                      height={40}
                                      className="rounded-md bg-muted"
                                  />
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
                <div className="space-y-4 pt-4">
                    <p className="text-sm font-medium">2. Add Your Reason</p>
                    <div className="relative p-2 rounded-md bg-muted border">
                         <div className="flex items-center gap-4">
                            <Image
                                src={selectedEpisode.artworkUrl}
                                alt={selectedEpisode.podcastName}
                                width={40}
                                height={40}
                                className="rounded-md"
                            />
                            <div>
                                <p className="font-semibold text-sm line-clamp-1">{selectedEpisode.episodeTitle}</p>
                                <p className="text-xs text-muted-foreground">{selectedEpisode.podcastName}</p>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6"
                            onClick={handleClearSelection}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="reason">Why should we listen to this?</Label>
                        <Textarea 
                          id="reason" 
                          placeholder="It was super interesting because..." 
                          required 
                          value={reason}
                          onChange={e => setReason(e.target.value)}
                        />
                    </div>
                </div>
              )}
            </form>
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="suggest-podcast-form" disabled={!selectedEpisode || !reason}>Submit Suggestion</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

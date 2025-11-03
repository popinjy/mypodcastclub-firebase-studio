
'use client';

import { useState } from 'react';
import type { PodcastEpisode } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Search } from 'lucide-react';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';

interface SearchPodcastDialogProps {
  children: React.ReactNode;
  onSelectPodcast: (podcast: PodcastEpisode) => void;
}

export function SearchPodcastDialog({ children, onSelectPodcast }: SearchPodcastDialogProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await searchPodcastEpisodes({ query: searchQuery });
      setSearchResults(results);
    } catch (error) {
      console.error('Podcast search error:', error);
      toast({ title: 'Search failed', variant: 'destructive' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelect = (episode: PodcastEpisode) => {
    onSelectPodcast(episode);
    setOpen(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Attach a Podcast Episode</DialogTitle>
          <DialogDescription>Search for an episode to attach to your reply.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search for an episode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
            />
            <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching || !searchQuery.trim()}>
              {isSearching ? <Loader2 className="animate-spin" /> : <Search />}
            </Button>
          </div>

          {searchResults.length > 0 && (
            <ScrollArea className="h-60 border rounded-md">
              <div className="p-2 space-y-1">
                {searchResults.map((episode) => (
                  <div
                    key={episode.trackId}
                    className="flex items-center gap-3 p-2 rounded-md hover:bg-muted cursor-pointer"
                    onClick={() => handleSelect(episode)}
                  >
                    <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded" />
                    <div className="flex-1 truncate">
                      <p className="font-semibold text-sm truncate">{episode.episodeTitle}</p>
                      <p className="text-xs text-muted-foreground truncate">{episode.podcastName}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

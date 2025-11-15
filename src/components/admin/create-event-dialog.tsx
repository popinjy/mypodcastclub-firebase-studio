
'use client';

import { useState, useRef } from 'react';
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
import { PlusCircle, Calendar as CalendarIcon, Loader2, Search, X, Link as LinkIcon } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import type { Club, ClubEvent, PodcastEpisode, PublicEvent } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { LocationAutocompleteInput } from './location-autocomplete-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '@/lib/utils';

const MAX_PODCASTS = 3;

const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString());
const minutes = ['00', '15', '30', '45'];

export function CreateEventDialog({ club }: { club: Club }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const [date, setDate] = useState<Date>();
  const [location, setLocation] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisodes, setSelectedEpisodes] = useState<PodcastEpisode[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const resetForm = () => {
    formRef.current?.reset();
    setDate(undefined);
    setLocation('');
    setSelectedEpisodes([]);
    setSearchQuery('');
    setSearchResults([]);
    setIsSearching(false);
  };

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const results = await searchPodcastEpisodes({ query: searchQuery });
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search for podcasts:', error);
      toast({
        variant: 'destructive',
        title: 'Search Failed',
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectEpisode = (episode: PodcastEpisode) => {
    if (selectedEpisodes.length < MAX_PODCASTS && !selectedEpisodes.some(e => e.trackId === episode.trackId)) {
        setSelectedEpisodes(prev => [...prev, episode]);
    } else if (selectedEpisodes.length >= MAX_PODCASTS) {
        toast({ variant: 'destructive', title: `You can select a maximum of ${MAX_PODCASTS} episodes.`})
    }
    setSearchResults([]);
    setSearchQuery('');
  };
  
  const handleRemoveEpisode = (trackId: number) => {
      setSelectedEpisodes(prev => prev.filter(e => e.trackId !== trackId));
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!firestore) return;

    const formData = new FormData(event.currentTarget);
    const title = formData.get('title') as string;
    let hour = parseInt(formData.get('hour') as string, 10);
    const minute = formData.get('minute') as string;
    const ampm = formData.get('ampm') as 'AM' | 'PM';
    const timezone = formData.get('timezone') as string;
    const virtualLink = formData.get('virtualLink') as string;
    const details = formData.get('details') as string;
    
    if (!title || !date || !hour || !minute || !ampm) {
      toast({ variant: 'destructive', title: 'Please fill out all required fields.' });
      return;
    }

    if (ampm === 'PM' && hour !== 12) {
      hour += 12;
    } else if (ampm === 'AM' && hour === 12) {
      hour = 0;
    }

    const time = `${hour.toString().padStart(2, '0')}:${minute}`;

    const newEventRef = doc(collection(firestore, 'events'));
    const newPublicEventRef = doc(collection(firestore, 'publicEvents'), newEventRef.id);
    const batch = writeBatch(firestore);

    const newEvent: Omit<ClubEvent, 'id'> = {
      clubId: club.id,
      clubName: club.name,
      title,
      date,
      time: time,
      timezone,
      location: location || '',
      virtualLink: virtualLink || '',
      details: details || '',
      podcastEpisodes: selectedEpisodes.map(e => ({
          podcastName: e.podcastName,
          episodeTitle: e.episodeTitle,
          artworkUrl: e.artworkUrl,
          trackId: e.trackId,
          collectionId: e.collectionId,
      })),
      rsvps: {}
    };

    const publicEvent: Omit<PublicEvent, 'id'> = {
      clubId: club.id,
      clubName: club.name,
      title,
      date,
      time: time,
      timezone,
      location: location || '',
      virtualLink: virtualLink || '',
      podcastEpisodes: selectedEpisodes.map(e => ({
          podcastName: e.podcastName,
          episodeTitle: e.episodeTitle,
          artworkUrl: e.artworkUrl,
          trackId: e.trackId,
          collectionId: e.collectionId,
      })),
    };

    batch.set(newEventRef, newEvent);
    batch.set(newPublicEventRef, publicEvent);

    try {
      await batch.commit();
      toast({
        title: "Event Created!",
        description: `${title} has been scheduled.`,
      });
      setOpen(false);
    } catch (e) {
        console.error("Error creating event:", e);
        toast({
            variant: "destructive",
            title: "Error Creating Event",
            description: "There was a problem saving the event. Please check your connection and try again."
        });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create New Event
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">New Event for {club.name}</DialogTitle>
          <DialogDescription>Fill out the details for your new event.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="pr-6 -mr-6">
          <form ref={formRef} onSubmit={handleSubmit} id="create-event-form" className="py-4 space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Event Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, 'PPP') : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent side="bottom" className="w-auto p-0 z-[100]" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="grid gap-2">
                <Label>Time</Label>
                 <div className="flex gap-2">
                    <Select name="hour">
                      <SelectTrigger><SelectValue placeholder="Hour"/></SelectTrigger>
                      <SelectContent>
                        {hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select name="minute">
                      <SelectTrigger><SelectValue placeholder="Min"/></SelectTrigger>
                      <SelectContent>
                        {minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <RadioGroup name="ampm" className="flex items-center">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="AM" id="am-create"/>
                            <Label htmlFor="am-create" className="cursor-pointer">AM</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="PM" id="pm-create" />
                            <Label htmlFor="pm-create" className="cursor-pointer">PM</Label>
                        </div>
                    </RadioGroup>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="location">Location (Optional)</Label>
                  <LocationAutocompleteInput
                    value={location}
                    onChange={setLocation}
                  />
                </div>
                <div className="grid gap-2">
                <Label htmlFor="virtualLink">Virtual Link (Optional)</Label>
                 <div className="relative">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="virtualLink" name="virtualLink" placeholder="e.g., Zoom or Discord link" className="pl-9" />
                </div>
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div className="grid gap-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select name="timezone" defaultValue="America/New_York">
                        <SelectTrigger>
                            <SelectValue placeholder="Timezone" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                            <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                            <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                            <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                            <SelectItem value="Europe/London">Greenwich Mean Time (GMT)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="details">Details (Optional)</Label>
              <Textarea id="details" name="details" placeholder="Describe the event..." />
            </div>
             <div className="space-y-2">
                <Label htmlFor="podcast-search">Featured Podcasts (Optional, max {MAX_PODCASTS})</Label>
                
                {selectedEpisodes.length > 0 && (
                    <div className="space-y-2">
                    {selectedEpisodes.map(episode => (
                        <div key={episode.trackId} className="relative p-2 rounded-md bg-muted border flex items-center gap-4">
                            <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded-lg" />
                            <div>
                                <p className="font-semibold text-sm">{episode.episodeTitle}</p>
                                <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => handleRemoveEpisode(episode.trackId)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    </div>
                )}
                
                {selectedEpisodes.length < MAX_PODCASTS && (
                    <>
                    <div className="flex gap-2">
                        <Input
                        id="podcast-search"
                        placeholder="Search for an episode..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                        />
                        <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery} size="icon">
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                    </div>
                     {searchResults.length > 0 && (
                        <ScrollArea className="h-40 border rounded-md">
                            <div className="p-2 space-y-1">
                                {searchResults.map((episode) => (
                                <div key={episode.trackId} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectEpisode(episode)}>
                                    <Image src={episode.artworkUrl} alt={episode.podcastName} width={32} height={32} className="rounded-md bg-muted" />
                                    <div>
                                    <p className="font-semibold text-xs line-clamp-1">{episode.episodeTitle}</p>
                                    <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                    </div>
                                </div>
                                ))}
                            </div>
                        </ScrollArea>
                    )}
                    </>
                )}
            </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" form="create-event-form">Create Event</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

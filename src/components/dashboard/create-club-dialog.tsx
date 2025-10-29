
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
import { PlusCircle, UploadCloud, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useClubs } from '@/context/clubs-context';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Club } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { mockCurrentUser } from '@/lib/mock-data';

export function CreateClubDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { addClub } = useClubs();
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
    }
  };
  
  const resetForm = () => {
    setVisibility('public');
    setImagePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    
    if (!imagePreview) {
        toast({
            variant: "destructive",
            title: "Image Required",
            description: "Please upload an image for the club."
        });
        return;
    }
    
    // In a real app, this date would be dynamic. For now, it's static to avoid hydration errors with mock data.
    const nextEventDate = new Date('2024-01-08T12:00:00.000Z');

    const newClub: Omit<Club, 'id' | 'memberCount' | 'nextEvent' | 'events' | 'suggestions' | 'requests'> = {
      ownerId: mockCurrentUser.id,
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      location: formData.get('location') as string,
      interests: (formData.get('interests') as string).split(',').map(i => i.trim()),
      visibility: visibility,
      imageUrl: imagePreview,
      imageHint: 'custom upload',
    };

    addClub({
        ...newClub,
        id: (formData.get('name') as string).toLowerCase().replace(/\s+/g, '-'),
        memberCount: 1,
        nextEvent: {
            id: `evt-new-${Date.now()}`,
            clubId: '',
            clubName: newClub.name,
            title: `First meeting!`,
            date: nextEventDate,
            podcastTitle: 'Welcome!',
            podcastEpisodeTitle: 'Get to know your club',
            podcastArtworkUrl: 'https://picsum.photos/seed/welcome/100/100',
        },
        events: [],
        suggestions: [],
        requests: [],
    });

    toast({
      title: "Club Created!",
      description: "Your new podcast club has been successfully created.",
    });
    setOpen(false);
    resetForm();
    event.currentTarget.reset();
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      resetForm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Club
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">Create a New Podcast Club</DialogTitle>
          <DialogDescription>
            Fill out the details below to get your new club started.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="pr-6 -mr-6">
          <form onSubmit={handleSubmit} id="create-club-form" className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="image">Club Image</Label>
                  <div 
                      className="relative mt-1 flex justify-center items-center w-full h-40 border-2 border-dashed border-input rounded-lg cursor-pointer hover:bg-muted/50"
                      onClick={() => fileInputRef.current?.click()}
                  >
                      {imagePreview ? (
                          <>
                              <Image src={imagePreview} alt="Club image preview" fill className="object-cover rounded-lg" />
                               <Button 
                                  type="button" 
                                  variant="destructive" 
                                  size="icon" 
                                  className="absolute top-2 right-2 h-7 w-7 z-10"
                                  onClick={(e) => {
                                      e.stopPropagation();
                                      setImagePreview(null);
                                      if(fileInputRef.current) fileInputRef.current.value = '';
                                  }}
                              >
                                  <X className="h-4 w-4" />
                              </Button>
                          </>
                      ) : (
                          <div className="text-center text-muted-foreground">
                              <UploadCloud className="mx-auto h-10 w-10" />
                              <p className="mt-2 text-sm">Click to upload an image</p>
                              <p className="text-xs">PNG, JPG, GIF up to 10MB</p>
                          </div>
                      )}
                  </div>
                <Input id="image" name="image" type="file" className="hidden" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg, image/gif" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="name">Club Name</Label>
                <Input id="name" name="name" placeholder="e.g., The Podcrastinators" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" placeholder="What is your podcast club about?" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" placeholder="e.g., New York, NY" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="interests">Genres</Label>
                <Input id="interests" name="interests" placeholder="e.g., true crime, comedy, tech" />
                 <p className="text-xs text-muted-foreground">Separate genres with a comma.</p>
              </div>
               <div className="grid gap-2">
                <Label>Visibility</Label>
                 <RadioGroup defaultValue="public" name="visibility" onValueChange={(value: 'public' | 'private') => setVisibility(value)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="public" id="public" />
                    <Label htmlFor="public">Public</Label>
                  </div>
                  <p className="text-xs text-muted-foreground ml-6">Anyone can find and join this club.</p>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="private" id="private" />
                    <Label htmlFor="private">Private</Label>
                  </div>
                   <p className="text-xs text-muted-foreground ml-6">Only people with an invite link can join.</p>
                </RadioGroup>
              </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="create-club-form">Create Club</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState, useRef } from 'react';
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
import { PlusCircle, UploadCloud, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Club } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUser, useFirestore } from '@/firebase';
import { collection, serverTimestamp, addDoc } from 'firebase/firestore';
import { sendEmail } from '@/ai/flows/send-email-flow';
import { createGroupConversation } from '@/ai/flows/create-group-conversation-flow';

export function CreateClubDialog({ allClubs }: { allClubs: Club[] }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [interests, setInterests] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
          setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const resetForm = (form: HTMLFormElement | null = null) => {
    setVisibility('public');
    setImagePreview(null);
    setInterests('');
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
    form?.reset();
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user || !firestore) {
        toast({
            title: "Please Log In",
            description: "You must be logged in to create a club.",
        });
        router.push('/login');
        return;
    }
    
    const formData = new FormData(event.currentTarget);
    const clubName = formData.get('name') as string;

    // Check for unique club name
    if (allClubs.some(club => club.name.toLowerCase() === clubName.toLowerCase())) {
        toast({
            variant: "destructive",
            title: "Club Name Taken",
            description: "A club with this name already exists. Please choose another name."
        });
        return;
    }
    
    if (!imagePreview) {
        toast({
            variant: "destructive",
            title: "Image Required",
            description: "Please upload an image for the club."
        });
        return;
    }

    const newClubData: Partial<Club> = {
      ownerId: user.uid,
      name: clubName,
      description: formData.get('description') as string,
      location: formData.get('location') as string,
      interests: interests.split(',').map(i => i.trim()).filter(i => i), // Use state and filter empty strings
      visibility: visibility,
      imageUrl: imagePreview,
      imageHint: 'custom upload',
      memberCount: 1,
      members: { [user.uid]: 'owner' },
      createdAt: serverTimestamp(),
    };
    
    const clubsCollection = collection(firestore, 'clubs');
    
    try {
        const docRef = await addDoc(clubsCollection, newClubData);
        
        // Immediately create the group conversation after the club is created.
        const createdClubForFlow = {
            id: docRef.id,
            name: newClubData.name!,
            imageUrl: newClubData.imageUrl!,
            members: newClubData.members!,
        };
        
        // Use the new server-side flow to create the conversation
        await createGroupConversation(createdClubForFlow);


        toast({
          title: "Club Created!",
          description: "Your new podcast club has been successfully created.",
        });

        if (user.email) {
          // This is a fire-and-forget operation, no need to await
          sendEmail({
            to: user.email,
            from: 'noreply@clink-collective.com', // Must be a verified sender in SendGrid
            subject: `Welcome to ${clubName}!`,
            body: `You've successfully created your new podcast club: ${clubName}. Time to start the discussion!`,
          });
        }
    } catch (error) {
        console.error("Error creating club or sending email:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "There was a problem creating your club. Please try again."
        });
    }


    setOpen(false);
    resetForm(event.currentTarget);
  };

  const handleTriggerClick = () => {
    if (!user) {
      router.push('/login');
    } else {
      setOpen(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button onClick={handleTriggerClick}>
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
                <Input 
                  id="interests" 
                  name="interests" 
                  placeholder="e.g., true crime, comedy, tech"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                />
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
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" form="create-club-form">Create Club</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

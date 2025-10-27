'use client'

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from "@/hooks/use-toast";
import { Mail, MessageSquare, Copy, Link as LinkIcon } from 'lucide-react';

export function InviteDialog({ clubId, clubName }: { clubId: string, clubName: string }) {
  const [origin, setOrigin] = useState('');
  const { toast } = useToast();
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);
  
  const shareUrl = origin ? `${origin}/join/${clubId}` : '';

  const handleCopy = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Copied to clipboard!",
      description: "You can now share the invite link.",
    });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
          <Button className="w-full">
              <LinkIcon className="mr-2 h-4 w-4" />
              Share Invite Link
          </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
          <DialogHeader>
              <DialogTitle className="font-headline">Invite to {clubName}</DialogTitle>
              <DialogDescription>
                  Anyone with this link can join your club.
              </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2 mt-4">
              <div className="grid flex-1 gap-2">
                  <Label htmlFor="link" className="sr-only">
                  Link
                  </Label>
                  <Input
                      id="link"
                      value={shareUrl}
                      readOnly
                      placeholder="Generating link..."
                  />
              </div>
              <Button type="submit" size="sm" className="px-3" onClick={handleCopy} disabled={!shareUrl}>
                  <span className="sr-only">Copy</span>
                  <Copy className="h-4 w-4" />
              </Button>
          </div>
          <div className="flex justify-center gap-4 mt-4">
              <Button variant="outline" disabled={!shareUrl}><Mail className="mr-2 h-4 w-4" /> Email</Button>
              <Button variant="outline" disabled={!shareUrl}><MessageSquare className="mr-2 h-4 w-4" /> SMS</Button>
          </div>
      </DialogContent>
    </Dialog>
  );
}

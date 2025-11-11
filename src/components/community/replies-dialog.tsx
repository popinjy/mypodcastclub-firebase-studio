
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ReplyList, ReplyForm } from './reply-section';
import type { CommunityPost } from '@/lib/types';
import { useUser } from '@/firebase';
import { Button } from '../ui/button';
import Link from 'next/link';
import { LogIn } from 'lucide-react';

interface RepliesDialogProps {
  post: CommunityPost;
  children: React.ReactNode;
}

export function RepliesDialog({ post, children }: RepliesDialogProps) {
  const { user } = useUser();

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="w-[95vw] max-w-2xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Replies for "{post.topic}"</DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 -mx-6 px-6">
          <ReplyList postId={post.id} />
        </ScrollArea>
        <DialogFooter className="sm:justify-start -mx-6 px-6 pt-4 border-t">
          {user ? (
            <ReplyForm postId={post.id} />
          ) : (
            <div className="w-full flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Log in to leave a reply.</p>
                 <Button asChild size="sm">
                    <Link href={`/login?redirect=/discover/feed`}>
                    <LogIn className="mr-2 h-4 w-4" />
                    Log In
                    </Link>
                </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

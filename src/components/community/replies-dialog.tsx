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

interface RepliesDialogProps {
  post: CommunityPost;
  children: React.ReactNode;
}

export function RepliesDialog({ post, children }: RepliesDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Replies for "{post.topic}"</DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 -mx-6 px-6">
            <ReplyList postId={post.id} />
        </ScrollArea>
        <DialogFooter className="sm:justify-start -mx-6 px-6 pt-4 border-t">
          <ReplyForm postId={post.id} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

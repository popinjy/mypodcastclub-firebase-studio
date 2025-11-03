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
      <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Replies for "{post.topic}"</DialogTitle>
        </DialogHeader>
        <div className="flex-1 min-h-0 -mx-6 px-6">
          <ScrollArea className="h-full">
              <ReplyList postId={post.id} />
          </ScrollArea>
        </div>
        <DialogFooter className="sm:justify-start -mx-6 px-6 pt-4 border-t flex-shrink-0">
          <ReplyForm postId={post.id} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

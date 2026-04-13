
ALTER TABLE public.global_chat_messages
ADD COLUMN is_pinned BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN edited_at TIMESTAMP WITH TIME ZONE;

-- Users can edit their own messages
CREATE POLICY "Users can update own messages"
ON public.global_chat_messages FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

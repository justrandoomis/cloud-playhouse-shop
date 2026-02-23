
-- Fix: The "System can create claims" policy is RESTRICTIVE, which means it blocks admin inserts
-- because admin's auth.uid() != review author's user_id
-- Drop the restrictive policy and recreate as PERMISSIVE
DROP POLICY IF EXISTS "System can create claims" ON public.user_reward_claims;

CREATE POLICY "System can create claims"
ON public.user_reward_claims
FOR INSERT
WITH CHECK (
  auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role)
);

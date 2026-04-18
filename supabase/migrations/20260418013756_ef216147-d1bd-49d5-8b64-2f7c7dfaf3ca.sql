
DROP POLICY IF EXISTS "Validate user notification content" ON public.notifications;

CREATE POLICY "Validate user notification content"
ON public.notifications
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR (
    user_id = auth.uid()
    AND type IN ('login', 'bookmark', 'download')
    AND message IS NOT NULL
    AND length(btrim(message)) BETWEEN 1 AND 280
  )
);

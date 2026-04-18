
-- Ensure RLS is enabled on realtime.messages
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

-- Drop any prior versions so this migration is idempotent
DROP POLICY IF EXISTS "Authenticated read own/admin topics" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated write own/admin topics" ON realtime.messages;

-- SELECT (subscribe / receive on a channel)
CREATE POLICY "Authenticated read own/admin topics"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  realtime.topic() = 'user:' || auth.uid()::text
  OR (
    realtime.topic() = 'admins'
    AND public.has_role(auth.uid(), 'admin')
  )
);

-- INSERT (send broadcast / presence on a channel)
CREATE POLICY "Authenticated write own/admin topics"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  realtime.topic() = 'user:' || auth.uid()::text
  OR (
    realtime.topic() = 'admins'
    AND public.has_role(auth.uid(), 'admin')
  )
);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 1. Require a valid JWT
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const url = Deno.env.get('SUPABASE_URL')!
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!
    const authClient = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
    })

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: authError } = await authClient.auth.getClaims(token)
    if (authError || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const callerId = claimsData.claims.sub as string

    // 2. Parse and validate input
    const body = await req.json().catch(() => ({}))
    const sanitize = (v: unknown, max: number) =>
      typeof v === 'string' ? v.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, max) : ''

    const student_name = sanitize(body.student_name, 120)
    const register_number = sanitize(body.register_number, 40) || null
    const login_time = sanitize(body.login_time, 20)

    if (!student_name || !login_time) {
      return new Response(JSON.stringify({ error: 'Invalid input' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 3. Use service role for admin lookup + insert
    const supabase = createClient(
      url,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Verify caller is the actual student (defense-in-depth)
    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('name, register_number')
      .eq('user_id', callerId)
      .maybeSingle()

    if (!callerProfile) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Get admin user ids
    const { data: adminRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')

    if (!adminRoles || adminRoles.length === 0) {
      return new Response(JSON.stringify({ message: 'No admin found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Insert one notification per admin (using verified caller name/regno)
    const safeName = callerProfile.name ?? student_name
    const safeReg = callerProfile.register_number ?? register_number
    for (const role of adminRoles) {
      await supabase.from('notifications').insert({
        user_id: role.user_id,
        message: `📧 ${safeName} (${safeReg ?? 'N/A'}) first login today at ${login_time}`,
        type: 'email_alert',
        details: {
          student_name: safeName,
          register_number: safeReg,
          login_time,
          alert_type: 'first_login_today',
        },
      })
    }

    return new Response(JSON.stringify({ success: true, admins_notified: adminRoles.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Internal error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})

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
    const { student_name, register_number, login_time } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get admin email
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

    // Get admin user emails
    const adminEmails: string[] = []
    for (const role of adminRoles) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('user_id', role.user_id)
        .single()
      if (profile?.email) adminEmails.push(profile.email)
    }

    // Use Lovable AI gateway to send notification (log for now, as email domain isn't set up)
    // Store the alert in notifications table for admin visibility
    for (const role of adminRoles) {
      await supabase.from('notifications').insert({
        user_id: role.user_id,
        message: `📧 Email Alert: ${student_name} (${register_number ?? 'N/A'}) first login today at ${login_time}`,
        type: 'email_alert',
        details: {
          student_name,
          register_number,
          login_time,
          admin_emails: adminEmails,
          alert_type: 'first_login_today',
        },
      })
    }

    console.log(`Login alert sent for ${student_name} to admins: ${adminEmails.join(', ')}`)

    return new Response(JSON.stringify({ success: true, admins_notified: adminEmails.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})

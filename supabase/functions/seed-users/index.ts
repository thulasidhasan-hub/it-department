import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const results: string[] = [];

  // Create admin
  const { data: adminData, error: adminErr } = await supabase.auth.admin.createUser({
    email: "thulasidhasan2005@gmail.com",
    password: "thulasi007",
    email_confirm: true,
    user_metadata: { name: "Admin Thulasidhasan", role: "admin" },
  });
  if (adminErr) {
    results.push(`Admin: ${adminErr.message}`);
  } else {
    results.push(`Admin created: ${adminData.user.id}`);
  }

  // Create students 621824205001 to 621824205032
  for (let i = 1; i <= 32; i++) {
    const regNo = `62182420500${i.toString().padStart(2, "0")}`;
    // Fix: numbers 1-9 need proper padding for the full ID
    const fullRegNo = `621824205${i.toString().padStart(3, "0")}`;
    const email = `${fullRegNo}@student.dit.edu`;
    const { error } = await supabase.auth.admin.createUser({
      email,
      password: fullRegNo,
      email_confirm: true,
      user_metadata: { name: `Student ${fullRegNo}`, register_number: fullRegNo, role: "student" },
    });
    results.push(`${fullRegNo}: ${error ? error.message : "OK"}`);
  }

  // Create students 621824205701 and 621824205702
  for (const id of ["621824205701", "621824205702"]) {
    const email = `${id}@student.dit.edu`;
    const { error } = await supabase.auth.admin.createUser({
      email,
      password: id,
      email_confirm: true,
      user_metadata: { name: `Student ${id}`, register_number: id, role: "student" },
    });
    results.push(`${id}: ${error ? error.message : "OK"}`);
  }

  return new Response(JSON.stringify({ results }, null, 2), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});

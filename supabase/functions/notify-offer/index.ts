// supabase/functions/notify-offer/index.ts
// Deploy with: supabase functions deploy notify-offer
//
// This function is triggered by a Supabase Database Webhook:
//   Table: offers
//   Event: INSERT
//   URL:   https://<project>.supabase.co/functions/v1/notify-offer
//
// Set these secrets in Supabase Dashboard > Edge Functions > Secrets:
//   RESEND_API_KEY  - from resend.com (free tier: 3,000 emails/month)
//   FROM_EMAIL      - e.g. mystreet@yourdomain.com

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const payload = await req.json()
    const offer = payload.record

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Fetch request + poster email
    const { data: request } = await supabase
      .from('requests')
      .select('title, description, profiles(name, email)')
      .eq('id', offer.request_id)
      .single()

    // Fetch volunteer name
    const { data: volunteer } = await supabase
      .from('profiles')
      .select('name, address')
      .eq('id', offer.volunteer_id)
      .single()

    if (!request?.profiles?.email) {
      return new Response(JSON.stringify({ ok: true, skipped: 'no email' }), { headers: corsHeaders })
    }

    const posterEmail = request.profiles.email
    const posterName  = request.profiles.name
    const appUrl      = Deno.env.get('APP_URL') ?? 'https://mystreet.app'
    const requestUrl  = `${appUrl}/requests/${offer.request_id}`

    // Send email via Resend
    const resendKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('FROM_EMAIL') ?? 'My Street <hello@mystreet.app>'

    const emailBody = `
Hi ${posterName},

Good news — your neighbor ${volunteer.name} (${volunteer.address}) has offered to help with your request:

"${request.title}"

${offer.message ? `Their message:\n"${offer.message}"\n` : ''}
Review the offer and accept or decline here:
${requestUrl}

—
My Street
    `.trim()

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [posterEmail],
        subject: `${volunteer.name} offered to help with "${request.title}"`,
        text: emailBody,
      }),
    })

    const data = await res.json()
    return new Response(JSON.stringify({ ok: true, resend: data }), { headers: corsHeaders })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: corsHeaders,
    })
  }
})

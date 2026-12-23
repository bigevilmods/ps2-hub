// Forward the user's JWT to PostgREST. The database checks the current hub role.
Deno.serve(async (req: Request) => {
  const headers = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"}
  if (req.method === "OPTIONS") return new Response(null,{headers})
  const auth = req.headers.get("authorization")
  if (req.method !== "POST" || !auth?.startsWith("Bearer ")) return new Response(null,{status:401,headers})
  const data = await req.json().catch(()=>null)
  if (typeof data?.hide !== "boolean" || typeof data.report !== "string") return new Response(null,{status:400,headers})
  const result = await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/review_report",{
    method:"POST",
    headers:{Authorization:auth,apikey:Deno.env.get("SUPABASE_ANON_KEY")!,"Content-Type":"application/json"},
    body:JSON.stringify({report:data.report,hide:data.hide})
  })
  return new Response(null,{status:result.status,headers})
})


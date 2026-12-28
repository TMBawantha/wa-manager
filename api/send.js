export default {
 async fetch(request) {
  const reply = (status,error) => Response.json(error ? {error} : {accepted:true}, {status,headers:{'Cache-Control':'no-store'}})
  if(request.method !== 'POST' || request.headers.get('content-type') !== 'application/json') return reply(400,'Invalid request')
  const {WA_TOKEN,WA_PHONE_ID,API_PASSWORD,WA_VERSION='v23.0'} = process.env
  if(!WA_TOKEN || !/^\d{5,25}$/.test(WA_PHONE_ID||'') || !/^v\d+\.\d+$/.test(WA_VERSION) || !API_PASSWORD || API_PASSWORD.length<16) return reply(503,'API setup incomplete')
  const {password,to,body,test} = await request.json().catch(()=>null) || {}
  if(password !== API_PASSWORD) return reply(403,'Invalid password')
  if(typeof to !== 'string'|| !/^[1-9]\d{7,14}$/.test(to)||/^120255501\d\d$/.test(to)||typeof body !== 'string'||!body.trim()||body.length>4096) return reply(400,'Invalid recipient or message')
  const content = test===true ? {type:'template',template:{name:'hello_world',language:{code:'en_US'}}} : {type:'text',text:{body}}
  try {
   const response = await fetch('https://graph.facebook.com/'+WA_VERSION+'/'+WA_PHONE_ID+'/messages',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+WA_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({messaging_product:'whatsapp',to,...content})
   })
   const data = await response.json()
   if(response.ok && data.messages?.[0]?.id) return reply(200)
   return reply(502,'Meta error '+(Number(data.error?.code)||response.status))
  } catch {return reply(502,'Delivery unknown. Check before retrying.')}
 }
}


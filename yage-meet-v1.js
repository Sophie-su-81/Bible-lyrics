(()=>{
const base='https://partner.dailylight.space/'
function welcome(){
const box=document.createElement('aside')
box.setAttribute('role','status')
box.style.cssText='position:fixed;bottom:calc(24px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:2147483646;width:min(310px,89vw);border-radius:14px;padding:19px 12px 14px;background:#fcfbf4fa;color:#214441;box-shadow:0 9px 48px #102e302e;text-align:center;font:14px/1.9 YaGeSerif,serif;letter-spacing:.035em;box-sizing:border-box'
box.innerHTML='<strong style="display:block;font-size:17px;letter-spacing:.08em;color:inherit">很高兴与你相遇。</strong>今天的相遇，已成为 1 点回忆。<br><a href="'+base+'#privacy" style="font-size:12px;color:#546e65;text-decoration:underline;text-underline-offset:3px">隐私说明</a><button type="button" aria-label="关闭相遇提示" style="position:absolute;top:0;right:0;background:none;border:none;width:34px;height:34px;color:#546e65;cursor:pointer;font-size:18px;padding:0">×</button>'
box.querySelector('button').onclick=()=>box.remove()
document.body.append(box)
let timer
const dismiss=()=>{clearTimeout(timer);timer=setTimeout(()=>box.remove(),6500)}
box.onmouseenter=box.onfocusin=()=>clearTimeout(timer)
box.onmouseleave=box.onfocusout=dismiss
dismiss()
}
if(location.origin===base.slice(0,-1)){window.yageWelcome=welcome;return}
if(window.top!==window.self)return
async function start(){
if(document.visibilityState!=='visible')return
document.removeEventListener('visibilitychange',start)
const visit=async value=>(await fetch(base+'visit',{method:'POST',credentials:'include',referrerPolicy:'no-referrer',headers:{'X-Partner':'1','Content-Type':'application/json'},body:JSON.stringify({action:'enter',value})})).json()
try{
let x=await visit('')
if(x.retry)x=await visit('retry')
if(x.first)welcome()
if(x.jump)location.assign(base+'#invite')
}catch{}
}
document.addEventListener('visibilitychange',start)
start()
})()

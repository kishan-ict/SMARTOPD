import { QRCodeSVG } from 'qrcode.react'
export default function QRDisplay({ token, name, code }: { token:string; name?:string; code?:string }) {
  return <div className="card text-center print:shadow-none">
    <h3 className="font-bold">SMART OPD Patient QR</h3>{name && <p className="text-sm">{name}{code?` · ${code}`:''}</p>}
    <div className="flex justify-center my-3"><QRCodeSVG value={token} size={180}/></div>
    <p className="text-xs text-slate-500 break-all">Credential prefix: {token.slice(0,20)}…<br/>QR contains no medical or personal data.</p>
    <button className="btn-primary mt-3 no-print" onClick={()=>window.print()}>Print OPD Booklet Label</button>
  </div>
}

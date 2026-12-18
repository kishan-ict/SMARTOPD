import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'

/** Camera scanner (ZXing). Also supports USB keyboard-wedge scanners & manual entry via parent callback. */
export default function QRScanner({ onRead }: { onRead: (t:string)=>void }) {
  const ref = useRef<HTMLVideoElement>(null); const readerRef = useRef<any>(null); const [err,setErr]=useState('')
  useEffect(() => {
    const reader = new BrowserQRCodeReader(); readerRef.current = reader
    reader.decodeFromVideoDevice(undefined, ref.current!, (result:any, e:any)=>{ if (result) onRead(result.getText()) })
      .catch((e:any)=>setErr('Camera unavailable or permission denied. Use USB scanner / manual entry below.'))
    return () => { try{ readerRef.current?.reset?.() }catch{} }
    // eslint-disable-next-line
  }, [])
  return <div><video ref={ref} className="w-full max-w-md rounded-xl border bg-black aspect-video" muted playsInline/>
    {err && <p className="text-amber-700 text-sm mt-2">{err}</p>}<p className="text-xs text-slate-500 mt-1">Point camera at patient QR. USB scanners type the code — focus the manual field and scan.</p></div>
}

/** Presentational panel: left original image, right editable extracted fields (used by Verification page). */
export default function VerificationPanel({ imageUrl, children }: { imageUrl?:string; children:React.ReactNode }) {
  return <div className="grid md:grid-cols-2 gap-4">
    <div className="card"><h3 className="font-semibold mb-2">Original Prescription</h3>
      {imageUrl ? <img src={imageUrl} alt="Original handwritten prescription" className="w-full rounded border"/> : <p className="text-slate-500 text-sm">No image available (PDF uploads can be downloaded from Prescription Capture).</p>}</div>
    <div className="card"><h3 className="font-semibold mb-2">AI Extraction — verify &amp; correct</h3>{children}</div>
  </div>
}

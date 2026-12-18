"""Live HTTP smoke/E2E against a running backend. Usage: python scripts/smoke_e2e.py [base_url]"""
import sys, io, json, urllib.request
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
def call(method, path, body=None, token=None, form=None, raw=None, ctype=None):
    data = None; headers = {}
    if token: headers["Authorization"] = f"Bearer {token}"
    if body is not None: data = json.dumps(body).encode(); headers["Content-Type"] = "application/json"
    elif raw is not None: data = raw; headers["Content-Type"] = ctype
    req = urllib.request.Request(BASE+path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

s, r = call("GET", "/api/health"); assert s == 200, r; print("health OK", r)
s, r = call("POST", "/api/auth/login", {"username":"admin","password":"Admin123!"})
assert s == 200, r; tok = r["access_token"]; print("login OK")
s, p = call("POST", "/api/patients", {"full_name":"Smoke Patient","sex":"M","phone":"9000000000"}, tok); assert s == 201, p
s, q = call("POST", f"/api/patients/{p['id']}/qr", None, tok); assert s == 201, q; print("patient+QR OK", p["patient_code"])
s, pr = call("POST", "/api/qr/resolve", {"token": q["token"]}, tok); assert s == 200 and pr["id"] == p["id"], pr; print("QR resolve OK")
s, v = call("POST", "/api/visits", {"patient_id": p["id"], "chief_complaint": "smoke fever"}, tok); assert s == 201, v
# upload sample PNG (1x1) multipart manually
png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000000020001e221bc330000000049454e44ae426082")
boundary = "----smoke"
body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"rx.png\"\r\nContent-Type: image/png\r\n\r\n").encode() + png + f"\r\n--{boundary}--\r\n".encode()
s, im = call("POST", f"/api/visits/{v['id']}/prescription", token=tok, raw=body, ctype=f"multipart/form-data; boundary={boundary}"); assert s == 201, im; print("upload OK")
s, ex = call("POST", f"/api/visits/{v['id']}/extract", token=tok, raw=f"------smoke\r\nContent-Disposition: form-data; name=\"manual_text\"\r\n\r\nfever Paracetamol 500mg 1-0-1 for 3 days\r\n------smoke--\r\n".encode(), ctype="multipart/form-data; boundary=----smoke")
assert s == 201, ex; print("extract OK", ex["status"], ex["engine"])
s, vf = call("POST", f"/api/extractions/{ex['id']}/verify", {"complaints":"fever","diagnoses":[{"name":"SmokeFever"}],"medications":[{"medicine_name":"Paracetamol","strength":"500mg","dosage":"1-0-1","duration":"3 days"}]}, tok)
assert s == 200 and vf["status"] == "VERIFIED", vf; print("verify OK")
s, an = call("GET", "/api/analytics/diseases", token=tok); assert any(d["diagnosis"]=="SmokeFever" for d in an), an; print("analytics (verified-only) OK", an)
print("SMOKE E2E PASSED")

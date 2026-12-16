# CISF Gate display — subdomain deployment

The CISF Gate Management System screen is part of the APACS frontend (same Next.js app, same
build, same `next start` process). It is served on its own subdomain by host-based routing in
`src/proxy.js`; no second app or second port is needed.

| URL | What it serves |
|---|---|
| `https://cisf.chennaiport.gov.in/` | CISF gate screen (the URL bar stays `/`) |
| `https://cisf.chennaiport.gov.in/<anything else>` | `404` — admin, dashboards and login are **not** reachable on the CISF host |
| `https://apacs.chennaiport.gov.in/cisf_gate` | the same screen on the main APACS domain |

> `cisf.chennaiport.gov.in` is used as the example name throughout. Replace it with the
> subdomain you are actually given.

## Files

| File | Purpose |
|---|---|
| `src/app/cisf_gate/page.js` | the screen (React client component) |
| `src/app/cisf_gate/layout.js` | page title, favicon, `noindex` |
| `src/app/cisf_gate/cisf-gate.css` | original styles, scoped under `.cisf-gate` |
| `public/cisf/*` | logo and camera images |
| `src/proxy.js` | maps the CISF host to `/cisf_gate`, returns 404 for other paths on that host |

## 1. DNS

Point the subdomain at the **same server** that serves `apacs.chennaiport.gov.in`:

```
cisf.chennaiport.gov.in.   CNAME   apacs.chennaiport.gov.in.
```

(or an `A` record with the same public IP).

## 2. TLS certificate

The subdomain needs its own certificate, or a certificate that lists both names.

```bash
# certbot + nginx example
sudo certbot --nginx -d cisf.chennaiport.gov.in
# or extend the existing certificate
sudo certbot --nginx -d apacs.chennaiport.gov.in -d cisf.chennaiport.gov.in
```

If certificates are issued by NIC or another government CA, request one for the subdomain.

## 3. Environment variable

Add to the frontend `.env` (or `.env.production`) on the server:

```
CISF_GATE_HOSTS=cisf.chennaiport.gov.in
```

Several hosts can be listed, comma-separated (for example a LAN name used by the gate kiosks):
`CISF_GATE_HOSTS=cisf.chennaiport.gov.in,cisf-gate.local`.

`src/proxy.js` reads this when the server runs. Set it before `npm run build` as well, so the build
and the running server always agree.

## 4. Reverse proxy

The proxy **must pass the original `Host` header** to Next. `src/proxy.js` decides by host name;
without the header every request looks like `localhost` and the subdomain shows the main site.

### nginx

```nginx
server {
    listen 80;
    server_name cisf.chennaiport.gov.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name cisf.chennaiport.gov.in;

    ssl_certificate     /etc/letsencrypt/live/cisf.chennaiport.gov.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/cisf.chennaiport.gov.in/privkey.pem;

    # Optional but recommended: the screen has no login, so limit it to the gate network.
    # allow 10.184.0.0/16;
    # deny  all;

    location / {
        proxy_pass         http://127.0.0.1:3000;   # same upstream as apacs.chennaiport.gov.in
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Forwarded-Host  $host;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
    }
}
```

### Apache (if that is what fronts APACS)

```apache
<VirtualHost *:443>
    ServerName cisf.chennaiport.gov.in
    SSLEngine on
    SSLCertificateFile    /path/to/cisf.crt
    SSLCertificateKeyFile /path/to/cisf.key

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"
    ProxyPass        / http://127.0.0.1:3000/
    ProxyPassReverse / http://127.0.0.1:3000/
</VirtualHost>
```

Test and reload the proxy: `sudo nginx -t && sudo systemctl reload nginx` (or
`sudo apachectl configtest && sudo systemctl reload apache2`).

## 5. Build and restart the frontend

```bash
cd HEP_Frontend
npm ci
npm run build          # needs internet: the postinstall/sync step downloads MediaPipe assets
# restart the running frontend the way it is normally managed, for example:
pm2 restart apacs-frontend      # or: systemctl restart apacs-frontend
```

Only one frontend process is involved: it serves both `apacs.` and `cisf.`.

## 6. Verify

```bash
# gate screen on the subdomain → 200 and the CISF title
curl -s https://cisf.chennaiport.gov.in/ | grep -o "<title>[^<]*</title>"
# other APACS pages are not exposed on the subdomain → 404
curl -s -o /dev/null -w "%{http_code}\n" https://cisf.chennaiport.gov.in/admin
# main site unchanged → 200
curl -s -o /dev/null -w "%{http_code}\n" https://apacs.chennaiport.gov.in/
```

Then open the subdomain in a browser and check the logo, the three camera images and the live clock.

## Local testing

`cisf.localhost` is always treated as a CISF host, and browsers resolve `*.localhost` to your own
machine. With `npm run dev` running, open **http://cisf.localhost:3000**.

## Notes before go-live

- **No login.** The screen is public on the subdomain. If it should only be visible at the gates,
  add the nginx `allow`/`deny` lines above (or put it behind the existing auth).
- **Sample data.** The panels show the sample data from the original design (`GATE_DATA` in
  `page.js`), and the green/red verification strips are click-to-toggle demo controls. Wire it to
  the gate-verification service (FRS, ANPR, container OCR, Form-13, blacklist) before
  using it operationally.
- **Security headers.** The global headers in `next.config.mjs` (CSP, HSTS,
  `frame-ancestors 'none'`, Permissions-Policy) apply to the subdomain too. When the page starts
  calling APIs, make sure the API origin is listed in the CSP `connect-src`.
- The original design source, `src/Web Final Changes CISF/`, is no longer used by the app. Move it
  out of `src/` (for example to `HEP_Frontend/design/`) or delete it once the conversion is accepted.

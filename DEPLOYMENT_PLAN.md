# QwinBot — Production Deployment & Scaling Plan

## 1. Domain & Server Stack (Cheapest + Scalable)
- **Domain:** `qweenel.in` (Hostinger — "Get only domain", ~₹588/year)
- **Primary VPS Pick:** **Hetzner Cloud (`CX22`)** — 2 vCPU, **4 GB RAM**, 40 GB NVMe SSD (~₹420/month / €3.99/mo)
  - Region: Singapore (lowest latency for India) or Germany
  - OS: **Ubuntu 24.04 LTS**
  - Scales vertically with 1 click (8 GB / 16 GB / 32 GB RAM) without changing IP or losing data.
- **Fallback (if Indian card fails on Hetzner):**
  - **AWS Lightsail (Mumbai):** $5/month (~₹430/mo, 90-day free trial eligible)
  - **DigitalOcean (Bangalore):** $6/month (~₹510/mo)

---

## 2. VPS Setup Commands (Ubuntu 24.04)

```bash
# 1. System update & Node.js 22
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx git
sudo npm install -g pm2

# 2. Clone / Upload QwinBot & build
cd /var/www/qwinbot
npm install
npm run build

# 3. Start Web App (port 3000) & WhatsApp Worker (port 3001) via PM2
pm2 start npm --name "qwinbot-web" -- run start
pm2 start whatsapp-worker.mjs --name "qwinbot-wa"
pm2 save
pm2 startup
```

### Nginx Reverse Proxy (`/etc/nginx/sites-available/qweenel.in`)
```nginx
server {
    server_name qweenel.in www.qweenel.in;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/qweenel.in /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d qweenel.in -d www.qweenel.in
```

---

## 3. Local Demo Checklist (Today's Client Demo)
- **Live Tunnel Command:** `/Users/aspireedge/.brew/bin/cloudflared tunnel --url http://localhost:3000`
- **Admin Login (`/login` → `/qwintech-admin`):** `+91 9376661536` · Code: `AD-1975`
- **Test Pg Owner Login (`/login` → `/`):** `+91 9978217711` · Code: `QB-1234`
- **Tenant Payment Proof Portal:** `/pay` (Room + Name selector → Screenshot upload → Owner verifies in `Billing → Proofs` → Auto-deletes file from disk)
- **WhatsApp Worker (`port 3001`):** Dual slots (`Owner WhatsApp` & `Dedicated PG Bot`) with `Send From` switcher.

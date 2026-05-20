# Deploy to Vercel

## Quick Deploy (Recommended)

1. **Push to GitHub**
   - Create a new GitHub repo (e.g. `snap-downloader`)
   - From the `nextjs-app/` folder, run:
     ```bash
     git init
     git add .
     git commit -m "Initial commit"
     git remote add origin https://github.com/YOUR_USERNAME/snap-downloader.git
     git push -u origin main
     ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com) → New Project
   - Import your GitHub repo
   - Vercel auto-detects Next.js — no config needed
   - Click **Deploy**

Your app will be live at `https://your-project.vercel.app`

## Notes

- **Video downloads with audio** require the ffmpeg binary (~90MB). Vercel **Pro** plan supports this. On the free Hobby plan, video-only downloads still work but audio may not merge.
- No environment variables are required for basic operation.
- The search and proxy routes have 30s / 60s timeouts configured via `vercel.json`.

## Local Development

```bash
cd nextjs-app
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

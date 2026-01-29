# Top 100 Movies (Today)

A tiny browser app that shows a **Top 100 list** from TMDB, ranked in order, with a **poster + description (overview)** for every movie.

## Requirements

- A **free TMDB API credential** (recommended: Read Access Token v4)
- A way to run a local static server (recommended: Python)

## Get a TMDB key/token

1. Create an account on TMDB.
2. In your TMDB account settings → API:
   - **Recommended:** copy your **Read Access Token (v4)**
   - Or use an **API Key (v3)**

## Run the app

### Option A (recommended): Built-in PowerShell server (no installs)

From this folder:

```powershell
./serve.ps1
```

Then open:

- http://localhost:5173/

If PowerShell blocks running scripts, use:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

### Option B: Python static server

If you have Python installed:

```powershell
python -m http.server 5173
```

### Option C: Just open the file

You *can* double-click `index.html`, but some browsers may block API calls due to CORS when using the `file://` protocol.

## Use the app

- Paste your TMDB credential into the app and click **Load Top 100**
- Choose **List**:
   - **Top Rated (all time)** (usually returns 100+ results)
   - **In Theaters (now playing)** (may return fewer than 100 depending on region)
- If using **In Theaters**, set **Region** (2-letter country code like `US`, `GB`, `CA`)
- Use the search box to filter by title

### URL parameters (optional)

- v4 token: `?token=YOUR_TOKEN`
- v3 key: `?key=YOUR_KEY`
- region: `?region=US`
- list: `?list=top_rated` or `?list=now_playing`

## Notes

- Data comes from TMDB’s `/movie/top_rated` or `/movie/now_playing` endpoints.
- This product uses the TMDB API but is not endorsed or certified by TMDB.

# Phone Testing with ngrok (Single Tunnel Setup)

Your application is now configured to serve both frontend and API from a single backend server.

## Setup Steps

### 1. Start FastAPI Backend
```powershell
cd backend
python main.py
```
This will:
- Start the API on `http://localhost:8000`
- Serve the React frontend from the same server
- Allow access via `/` (frontend) and `/api/*` (API endpoints)

### 2. Create ngrok Tunnel
In a new terminal:
```powershell
ngrok http 8000
```

This will output something like:
```
Web Interface         http://127.0.0.1:4040
Forwarding            https://YOUR_NGROK_URL.ngrok.io -> http://localhost:8000
```

### 3. Access from Phone
Copy the `https://YOUR_NGROK_URL.ngrok.io` URL and open it in your phone's browser.

## How It Works

✅ Single ngrok tunnel handles both:
- Frontend static files (React app at `/`)
- API requests (to `/api/*` endpoints)

✅ Same domain = No CORS issues
✅ Automatic HTTPS from ngrok
✅ Works on any device on the same network

## Architecture

```
Phone → ngrok (HTTPS) → Backend (Port 8000)
                          ├─ Frontend (static files)
                          └─ API (/api/*)
```

## Troubleshooting

### If you see API errors:
- Make sure backend is running (python main.py)
- Check that ngrok tunnel is active
- Verify API URL is `/api/*` (not `http://localhost:8000/api/*`)

### If frontend doesn't load:
- Rebuild frontend: `cd frontend && npm run build`
- Restart backend: `python main.py`

### If you need to rebuild frontend:
```powershell
cd frontend
npm run build
```
Then restart the backend.

## Notes
- The frontend will automatically use the correct domain from phone's address bar
- All API calls use relative paths (`/api/*`)
- No need to change any hardcoded URLs for mobile testing

Updated backend: Signup does NOT store in MongoDB until OTP verification.
Flow:
- POST /signup -> stores temp signup in Redis, sends OTP via Celery
- POST /verify-otp -> validates OTP, creates user in MongoDB, copies to Redis, deletes temp data
- POST /login -> classic username+password login
- GET /me -> token-based profile

Steps:
1. Copy .env.example to .env and fill SMTP and secrets.
2. Ensure Redis and MongoDB are running (docker or local).
3. Start Celery worker:
   celery -A celery_app.celery_app worker --loglevel=info --pool=solo
4. Start FastAPI:
   uvicorn main:app --reload
